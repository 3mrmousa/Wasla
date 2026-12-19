# Wasla Server

Backend REST API and WebRTC signaling server for **Wasla** — built with **Node.js 24**, **TypeScript**, **Express 5**, **Socket.IO 4**, **Zod 4**, and **Prisma 8 ORM** on **PostgreSQL 16**.

> For full-stack Docker setup and architecture, see the [root README](../README.md).

## Tech Stack

- **Runtime:** Node.js 24 + TypeScript (`tsx` for execution, `tsc` for type-checking)
- **HTTP & Signaling:** Express 5 + Socket.IO 4 (sharing one `node:http` server)
- **Database & ORM:** PostgreSQL 16 + Prisma 8 ORM (`@prisma/orm-postgres`)
- **Validation:** Zod 4
- **Container:** `node:24-alpine` (`Dockerfile`)

## Project Structure

```text
server/
├── src/
│   ├── middleware/
│   │   ├── validate.middleware.ts   # Zod validator for body, query (Express 5 safe), and params
│   │   └── error.middleware.ts      # Global Express error handler (AppError, ZodError, fallback)
│   ├── modules/
│   │   ├── health/
│   │   │   └── health.routes.ts     # GET /api/health
│   │   └── rooms/
│   │       ├── room.zod.ts          # 9-digit :code param schema
│   │       ├── room.routes.ts       # /api/rooms route bindings
│   │       ├── room.controller.ts   # HTTP request/response handlers
│   │       ├── room.service.ts      # Unique 9-digit code generation, expiry & status checks
│   │       └── room.repository.ts   # Prisma 8 ORM queries
│   ├── prisma/
│   │   ├── contract.prisma          # CallRoom model & CallRoomStatus enum
│   │   ├── contract.json            # Emitted Prisma 8 contract
│   │   ├── contract.d.ts            # Generated TypeScript contract types
│   │   └── db.ts                    # Postgres ORM client
│   ├── socket/
│   │   ├── socket.server.ts         # Socket.IO initialization & CORS config
│   │   └── socket.handlers.ts       # Room join/cap, WebRTC relays, disconnect room closure
│   ├── utils/
│   │   ├── code/generateRoomCode.ts # Cryptographic 9-digit code generator (node:crypto)
│   │   └── error/
│   │       ├── AppError.ts          # Operational HTTP error class
│   │       └── asyncHandler.ts      # Async controller error forwarder
│   └── server.ts                    # App bootstrap (Express + Socket.IO + DB connection)
├── migrations/                      # Prisma 8 migration snapshots
├── prisma.config.ts                 # Prisma CLI configuration
└── Dockerfile
```

## Environment Variables

Create `server/.env` for local development:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/wasla_db"
CLIENT_URL="http://localhost:5173"
PORT="5000"
```

## Scripts & Prisma 8 Commands

```bash
npm install                # Install dependencies
npm run dev                # Start server with live reload (tsx watch src/server.ts)
npm run build              # Compile TypeScript (tsc)
npx tsc --noEmit           # Type-check without emitting files
npm run contract:emit      # Regenerate contract.json & contract.d.ts after editing contract.prisma
npx prisma db init         # Bootstrap tables in a fresh PostgreSQL database
```

## REST Endpoints

- `GET /api/health` — Returns `{ status: "ok", engine: "Prisma 8", socket: "ready" }`
- `POST /api/rooms` — Generates a unique 9-digit room code (`WAITING`, 24h `expiresAt`)
- `GET /api/rooms/:code` — Validates a room (`404` missing, `410` closed/active/expired)
- `PATCH /api/rooms/:code/close` — Marks a room `CLOSED` with `endedAt`

## Socket.IO Events

- **Room lifecycle:** `join_room` → `room_joined` / `peer_joined` / `room_error`, `leave_room` / `disconnect` → `peer_left` (and closes `ACTIVE` rooms in PostgreSQL).
- **WebRTC relays:** `webrtc_offer`, `webrtc_answer`, `webrtc_ice_candidate` (forwarded to the other peer via `socket.to(code)`).

## Docker Build (Standalone)

```bash
docker build -t wasla-server .
```

