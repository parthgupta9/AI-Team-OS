# AI Team OS — Persistent Project Context

> Keep this file updated at the end of each completed milestone so any developer or AI assistant has exact, verified context.

## 1. Repository & Stack Overview

- **Workspace Root:** `e:\TeamOs` (git remote: `https://github.com/parthgupta9/AI-Team-OS.git`)
- **Architecture:** Modular Monolith backend + Next.js App Router frontend (separate directories, not a monorepo).
- **Backend (`ai-team-os-backend/`):**
  - Node.js `v22`, TypeScript (`NodeNext` ESM — relative TS imports use `.js` extensions), Fastify 5, Zod 4, Prisma 6.19.3 (`provider = "prisma-client"` outputting to `src/generated/prisma/`), `@fastify/jwt`, `bcryptjs`, `ioredis`.
- **Frontend (`ai-team-os-frontend/`):**
  - Next.js 16.5.3 (App Router, `src/`), React 19, TypeScript, Tailwind CSS v4.
- **Local Infrastructure (`ai-team-os-backend/docker-compose.yml`):**
  - PostgreSQL 16 (`ai-team-os-postgres`, `127.0.0.1:5432`, db `ai_team_os`)
  - Redis 7 (`ai-team-os-redis`, `127.0.0.1:6379`, AOF enabled)
  - MinIO (`ai-team-os-minio`, S3 API `127.0.0.1:9000`, console `127.0.0.1:9001`)
  - Mailpit (`ai-team-os-mailpit`, SMTP `127.0.0.1:1025`, web inbox `127.0.0.1:8025`)

---

## 2. Implemented Phases & Current State

### Phase 1 — Backend Foundation (Complete)
- `src/app.ts` — Fastify app with `@fastify/cors`, `@fastify/jwt`, health routes, and `/api/v1/*` modules.
- `src/server.ts` — Loads `.env` (`dotenv/config`), listens on `PORT` (default `5000`), gracefully disconnects Prisma & Redis on `SIGINT`/`SIGTERM`.
- `src/config/database.ts` — Singleton `PrismaClient` (`globalThis` cached in dev).
- `src/config/redis.ts` — Singleton `ioredis` client (`REDIS_URL`).
- Health endpoints: `GET /health`, `GET /health/db`, `GET /health/redis`.

### Phase 2 — Authentication & User Management (Complete)
- `prisma/schema.prisma`: `User` (`users` table) with migration `20261220103815_init_users`.
- `src/plugins/jwt.ts`: Registers `@fastify/jwt` (`1d` expiry, requires `JWT_SECRET` >= 32 chars) and types `request.user` (`{ sub, email, jti }`).
- `src/middleware/authenticate.ts`: Verifies JWT and checks Redis revocation (`revoked_jwt:<jti>`).
- `src/modules/auth/`:
  - `POST /api/v1/auth/register` — Zod v4 validation (`z.string().trim().toLowerCase().pipe(z.email())`), `bcryptjs` hashing, duplicate check (`409`).
  - `POST /api/v1/auth/login` — Credential verification, signs JWT with `jti`.
  - `GET /api/v1/auth/me` — Protected (`authenticate`).
  - `POST /api/v1/auth/logout` — Protected (`authenticate`), revokes JWT `jti` in Redis with remaining `exp` TTL.

### Phase 3 — Organizations, Workspaces & Multi-Tenant RBAC (Complete)
- `prisma/schema.prisma` (migration `20261221133214_add_organizations_workspaces`):
  - `Organization` (`organizations`)
  - `Workspace` (`workspaces`, `@@unique([organizationId, slug])`)
  - `WorkspaceMember` (`workspace_members`, `WorkspaceRole`: `OWNER > ADMIN > MANAGER > MEMBER > GUEST`)
  - `WorkspaceInvitation` (`workspace_invitations`, `InvitationStatus`: `PENDING`, `ACCEPTED`, `REVOKED`, `EXPIRED`)
- `src/middleware/require-workspace-role.ts`: Tenant isolation + RBAC guard (`requireWorkspaceRole(minRole)`), attaches `request.workspaceMember`.
- `src/modules/organizations/`:
  - `POST /api/v1/organizations` — Atomically creates Organization + initial Workspace + `OWNER` membership in `prisma.$transaction`.
  - `GET /api/v1/organizations`
- `src/modules/workspaces/`:
  - `POST /api/v1/workspaces`, `GET /api/v1/workspaces`, `GET /api/v1/workspaces/:workspaceId`
  - `GET /api/v1/workspaces/:workspaceId/members`, `PATCH /api/v1/workspaces/:workspaceId/members/:memberId`, `DELETE /api/v1/workspaces/:workspaceId/members/:memberId`
  - `GET/POST /api/v1/workspaces/:workspaceId/invitations`, `DELETE /api/v1/workspaces/:workspaceId/invitations/:invitationId`, `POST /api/v1/workspaces/invitations/:token/accept`

### Frontend App (`ai-team-os-frontend/`) (Complete for All Phases)
- `/` (`src/app/page.tsx`) — SaaS landing page, platform module cards, live API/PostgreSQL/Redis status (`SystemStatusBadge.tsx`).
- `/register` (`src/app/register/page.tsx`) & `/login` (`src/app/login/page.tsx`) — Dedicated auth pages using `AuthShell.tsx`.
- `/dashboard` (`src/app/dashboard/page.tsx`) — App shell with persistent sidebar (`AppShell.tsx`), workspace switcher, summary cards, organization/workspace creator, and invite acceptance (`WorkspaceHub.tsx`).
- `/notifications` (`src/app/notifications/page.tsx`) — Live in-app notifications inbox powered by BullMQ + Socket.IO (`NotificationsView.tsx`).
- `/workspaces/[workspaceId]` (`src/app/workspaces/[workspaceId]/page.tsx`) — Workspace view inside `AppShell` with member role management and invitation creation/revocation (`WorkspaceDetailView.tsx`).
- `/workspaces/[workspaceId]/projects` (`src/app/workspaces/[workspaceId]/projects/page.tsx`) — Workspace projects list & creation (`ProjectsListView.tsx`).
- `/workspaces/[workspaceId]/projects/[projectId]` (`src/app/workspaces/[workspaceId]/projects/[projectId]/page.tsx`) — 5-column Kanban board, task creation, status/priority/assignee updates, comments, and activity history (`ProjectKanbanView.tsx`).
- `/workspaces/[workspaceId]/messaging` (`src/app/workspaces/[workspaceId]/messaging/page.tsx`) — Real-time channels, direct messages, online presence, typing indicators, and message persistence (`MessagingView.tsx`).
- `/workspaces/[workspaceId]/documents` (`src/app/workspaces/[workspaceId]/documents/page.tsx`) — Knowledge documents & citation-grounded RAG Q&A (`DocumentsView.tsx`).
- `/workspaces/[workspaceId]/meetings` (`src/app/workspaces/[workspaceId]/meetings/page.tsx`) — Meeting rooms, notes, AI summaries & action-item extraction (`MeetingsView.tsx`).
- `/workspaces/[workspaceId]/ai` (`src/app/workspaces/[workspaceId]/ai/page.tsx`) — Workspace-aware AI Assistant with tool calling (`AiAssistantView.tsx`).
- `/workspaces/[workspaceId]/workflows` (`src/app/workspaces/[workspaceId]/workflows/page.tsx`) — AI Agents with human-in-the-loop approval & event-driven workflows (`WorkflowsView.tsx`).

### Phase 6 — Notifications & Background Jobs (Complete)
- `prisma/schema.prisma` (migration `20261222101257_add_notifications`): `Notification` (`notifications`, `NotificationType`: `TASK_ASSIGNED | TASK_COMMENTED | WORKSPACE_INVITE | DIRECT_MESSAGE | SYSTEM`).
- `src/queues/notification.queue.ts` — BullMQ `"notifications"` queue with exponential backoff retries.
- `src/workers/notification.worker.ts` — BullMQ worker persisting notifications to PostgreSQL, emitting `notification:new` over Socket.IO, and logging email dispatch.
- `src/modules/notifications/` — `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:notificationId/read`, `POST /api/v1/notifications/read-all`.
- Wired `enqueueNotification` into `tasks.service.ts` (task assignment & comments).

### Phase 5 — Real-Time Communication (Complete)
- `prisma/schema.prisma` (migration `20261222100806_add_messaging`):
  - `Channel` (`channels`, `ChannelType`: `PUBLIC | PRIVATE | DIRECT`, unique `[workspaceId, slug]` and `[workspaceId, directKey]`)
  - `ChannelMember` (`channel_members`, `lastReadAt`)
  - `Message` (`messages`)
- `src/plugins/socket.ts`: Socket.IO server attached to Fastify HTTP server, JWT + Redis revocation auth, `workspace:join`, `channel:join`, `typing:start/stop`, `presence:update`, and `message:new` broadcasts.
- `src/modules/messaging/`: `GET/POST /api/v1/workspaces/:workspaceId/messaging/channels`, `POST .../channels/direct`, `GET/POST .../channels/:channelId/messages`, `POST .../channels/:channelId/read`.

### Phase 4 — Project & Task Management (Complete)
- `prisma/schema.prisma` (migration `20261221143610_add_projects_tasks`):
  - `Project` (`projects`, unique `[workspaceId, key]`)
  - `Task` (`tasks`, `TaskStatus`: `BACKLOG | TODO | IN_PROGRESS | IN_REVIEW | DONE`, `TaskPriority`: `LOW | MEDIUM | HIGH | URGENT`, `labels`, `dueDate`, `position`)
  - `TaskComment` (`task_comments`)
  - `TaskActivity` (`task_activities` — logs `CREATED`, `STATUS_CHANGED`, `PRIORITY_CHANGED`, `ASSIGNEE_CHANGED`, `COMMENTED`)
- `src/modules/projects/` — `GET/POST /api/v1/workspaces/:workspaceId/projects`, `GET/PATCH/DELETE /api/v1/workspaces/:workspaceId/projects/:projectId`
- `src/modules/tasks/` — `GET/POST /api/v1/workspaces/:workspaceId/projects/:projectId/tasks`, `GET/PATCH/DELETE /api/v1/workspaces/:workspaceId/tasks/:taskId`, `POST /api/v1/workspaces/:workspaceId/tasks/:taskId/comments`

---

## 3. Running Locally (Windows PowerShell)

1. Start **Docker Desktop**, then start Postgres & Redis:
   ```powershell
   cd e:\TeamOs\ai-team-os-backend
   docker compose up -d
   ```
2. Start Backend (`http://localhost:5000`):
   ```powershell
   cd e:\TeamOs\ai-team-os-backend
   npm run dev
   ```
3. Start Frontend (`http://localhost:3000`):
   ```powershell
   cd e:\TeamOs\ai-team-os-frontend
   npm run dev
   ```

### Important Engineering Notes
- **Prisma Client:** If `npx prisma generate` hits `EPERM` on `query_engine-windows.dll.node`, stop `npm run dev` first (`Ctrl+C`).
- **Zod v4:** Always trim/lowercase before `z.email()` using `z.string().trim().toLowerCase().pipe(z.email(...))`.
- **Secrets:** Never commit `.env` or `.env.local`. Document keys in `.env.example`.
- **Non-negotiable Rules:** Keep Node.js + Fastify (no NestJS), keep separate backend/frontend directories, enforce `requireWorkspaceRole` on all workspace-scoped routes, and test each milestone before moving on.

---

### Phases 8–13 — AI Assistant, Agents, RAG, Meetings, Workflows & Docker (Complete)
- Migration `20261222102254_add_ai_docs_meetings_workflows`: `AiConversation`, `AiMessage`, `AgentRun`, `Document`, `DocumentChunk`, `Meeting`, `Workflow`, `WorkflowExecution`.
- `src/modules/ai/` — Google Gemini (`GEMINI_API_KEY`, `gemini-2.0-flash` + `text-embedding-004` embeddings), OpenAI/Anthropic + local-fallback LLM client (`llm.client.ts`), workspace-aware AI Assistant, and `TASK_PLANNER` / `PROJECT_MANAGER` / `RESEARCH_AGENT` with human-in-the-loop approval.
- `src/config/storage.ts` — S3-compatible client wired to local MinIO (`http://localhost:9000`).
- `src/config/mailer.ts` — SMTP mailer (`nodemailer`) wired to local Mailpit (`localhost:1025`, inbox at `http://localhost:8025`).
- `src/modules/documents/` — Document indexing, chunking, vector similarity retrieval, and citation-grounded RAG Q&A.
- `src/modules/meetings/` — Meeting rooms, notes, and AI summary + action-item extraction.
- `src/modules/workflows/` — Event-driven workflows (auto-triggered on `TASK_MOVED_TO_REVIEW` in `tasks.service.ts`) + execution logs.
- Production `Dockerfile` added for both `ai-team-os-backend/` and `ai-team-os-frontend/`.
- Root `docker-compose.prod.yml` (runs Postgres, Redis, backend with `prisma migrate deploy`, and frontend).
- `.github/workflows/ci.yml` (runs backend typecheck/build and frontend typecheck/lint on `main`).
- Global Fastify 404/error handlers and configurable `CORS_ORIGIN` in `src/app.ts`.
- `TASK_CREATED` workflow trigger wired in `src/modules/tasks/tasks.service.ts`.
- Live unread notification badge count in `AppShell.tsx` and all landing page badges updated to `Live`.
