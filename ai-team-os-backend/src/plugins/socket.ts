import type { FastifyInstance } from "fastify";
import { Server as SocketIOServer, type Socket } from "socket.io";
import { prisma } from "../config/database.js";
import { isTokenRevoked } from "../modules/auth/auth.service.js";
import { assertChannelAccess } from "../modules/messaging/messaging.service.js";

interface SocketUser {
  sub: string;
  email: string;
  jti?: string;
}

let ioInstance: SocketIOServer | null = null;

// workspaceId -> Map<userId, Set<socketId>>
const workspacePresence = new Map<string, Map<string, Set<string>>>();

function getOnlineUserIds(workspaceId: string): string[] {
  const usersMap = workspacePresence.get(workspaceId);
  if (!usersMap) return [];
  return Array.from(usersMap.keys());
}

function addPresence(workspaceId: string, userId: string, socketId: string) {
  let usersMap = workspacePresence.get(workspaceId);
  if (!usersMap) {
    usersMap = new Map();
    workspacePresence.set(workspaceId, usersMap);
  }
  let sockets = usersMap.get(userId);
  if (!sockets) {
    sockets = new Set();
    usersMap.set(userId, sockets);
  }
  sockets.add(socketId);
}

function removeSocketPresence(userId: string, socketId: string): string[] {
  const affectedWorkspaces: string[] = [];

  for (const [workspaceId, usersMap] of workspacePresence.entries()) {
    const sockets = usersMap.get(userId);
    if (!sockets) continue;

    sockets.delete(socketId);
    if (sockets.size === 0) {
      usersMap.delete(userId);
      affectedWorkspaces.push(workspaceId);
    }
    if (usersMap.size === 0) {
      workspacePresence.delete(workspaceId);
    }
  }

  return affectedWorkspaces;
}

export function emitNewMessage(channelId: string, message: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`channel:${channelId}`).emit("message:new", message);
}

export function emitUserNotification(
  userId: string,
  notification: unknown,
): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit("notification:new", notification);
}

export function registerSocketIO(app: FastifyInstance): SocketIOServer {
  const io = new SocketIOServer(app.server, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const rawToken = socket.handshake.auth?.token;
      const token =
        typeof rawToken === "string"
          ? rawToken.replace(/^Bearer\s+/i, "")
          : null;

      if (!token) {
        return next(new Error("Unauthorized: missing token"));
      }

      const payload = app.jwt.verify<SocketUser>(token);
      if (payload.jti && (await isTokenRevoked(payload.jti))) {
        return next(new Error("Unauthorized: token revoked"));
      }

      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("Unauthorized: invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = socket.data.user as SocketUser;
    void socket.join(`user:${user.sub}`);

    socket.on(
      "workspace:join",
      async (workspaceId: unknown, ack?: (ok: boolean) => void) => {
        if (typeof workspaceId !== "string") {
          ack?.(false);
          return;
        }

        const member = await prisma.workspaceMember.findUnique({
          where: {
            workspaceId_userId: { workspaceId, userId: user.sub },
          },
          select: { id: true },
        });

        if (!member) {
          ack?.(false);
          return;
        }

        await socket.join(`workspace:${workspaceId}`);
        addPresence(workspaceId, user.sub, socket.id);
        io.to(`workspace:${workspaceId}`).emit("presence:update", {
          workspaceId,
          onlineUserIds: getOnlineUserIds(workspaceId),
        });
        ack?.(true);
      },
    );

    socket.on(
      "channel:join",
      async (
        payload: { workspaceId?: unknown; channelId?: unknown },
        ack?: (ok: boolean) => void,
      ) => {
        if (
          typeof payload?.workspaceId !== "string" ||
          typeof payload?.channelId !== "string"
        ) {
          ack?.(false);
          return;
        }

        try {
          await assertChannelAccess(
            payload.workspaceId,
            payload.channelId,
            user.sub,
          );
          await socket.join(`channel:${payload.channelId}`);
          ack?.(true);
        } catch {
          ack?.(false);
        }
      },
    );

    socket.on("channel:leave", (channelId: unknown) => {
      if (typeof channelId === "string") {
        void socket.leave(`channel:${channelId}`);
      }
    });

    socket.on(
      "typing:start",
      (payload: { channelId?: unknown; userName?: unknown }) => {
        if (typeof payload?.channelId !== "string") return;
        socket.to(`channel:${payload.channelId}`).emit("typing:update", {
          channelId: payload.channelId,
          userId: user.sub,
          userName:
            typeof payload.userName === "string"
              ? payload.userName
              : user.email,
          isTyping: true,
        });
      },
    );

    socket.on("typing:stop", (payload: { channelId?: unknown }) => {
      if (typeof payload?.channelId !== "string") return;
      socket.to(`channel:${payload.channelId}`).emit("typing:update", {
        channelId: payload.channelId,
        userId: user.sub,
        isTyping: false,
      });
    });

    socket.on("disconnect", () => {
      const affectedWorkspaces = removeSocketPresence(user.sub, socket.id);
      for (const workspaceId of affectedWorkspaces) {
        io.to(`workspace:${workspaceId}`).emit("presence:update", {
          workspaceId,
          onlineUserIds: getOnlineUserIds(workspaceId),
        });
      }
    });
  });

  ioInstance = io;
  return io;
}
