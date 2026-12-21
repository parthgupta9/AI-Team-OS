import bcrypt from "bcryptjs";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { redis } from "../../config/redis.js";
import { AppError } from "../../utils/app-error.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

const SALT_ROUNDS = 10;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const existingUser = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: publicUserSelect,
    });
  } catch (error) {
    // Handle concurrent duplicate-email race condition
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError("An account with this email already exists", 409);
    }

    throw error;
  }
}

export async function verifyUserCredentials(
  input: LoginInput,
): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...publicUserSelect,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(
    input.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

export async function getUserById(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
}

const REVOKED_JWT_PREFIX = "revoked_jwt:";
const DEFAULT_TOKEN_TTL_SECONDS = 60 * 60 * 24;

export async function revokeToken(jti: string, exp?: number): Promise<void> {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const ttlSeconds = exp
    ? Math.max(1, exp - nowSeconds)
    : DEFAULT_TOKEN_TTL_SECONDS;

  await redis.set(`${REVOKED_JWT_PREFIX}${jti}`, "1", "EX", ttlSeconds);
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  const exists = await redis.exists(`${REVOKED_JWT_PREFIX}${jti}`);
  return exists === 1;
}
