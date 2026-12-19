# Wasla

A hands-on demo project built to explore and learn **WebRTC** and **Docker** under the hood — featuring 1-on-1 peer-to-peer video/audio calling, Socket.IO signaling, STUN/ICE negotiation, live screen sharing via `RTCRtpSender.replaceTrack()`, and full **Docker Compose** containerization behind an Nginx reverse proxy.

> Built as a learning & exploration project for WebRTC and Docker fundamentals.

## Features

- **Temporary 9-digit rooms** — Create a call room with one click (no accounts required) using cryptographically generated 9-digit codes (`node:crypto`).
- **One-time-use room lifecycle** — Rooms transition `WAITING` → `ACTIVE` → `CLOSED` in PostgreSQL and close permanently once an active call ends, with a 24-hour expiration TTL for unused rooms.
- **Direct P2P audio & video** — Media streams directly between browsers via native WebRTC APIs while Express + Socket.IO handle room state and signaling only.
- **In-call controls** — Mute/unmute mic, toggle camera, and toggle screen sharing (mutually exclusive with camera, automatically restoring the camera when stopping from the browser's built-in sharing bar).
- **Validated & structured API** — Zod request validation (`validate.middleware.ts`), centralized error handling (`AppError` + `error.middleware.ts`), and layered module architecture (`routes` → `controller` → `service` → `repository`).
- **One-command Docker stack** — Runs PostgreSQL 16 (with healthcheck & persistent volume), Node.js/Express/Socket.IO, and a multi-stage React + Nginx container on `http://localhost:8080` with same-origin routing (no CORS issues).

## Architecture

```text
Browser (http://localhost:8080)
  └── Nginx (client container, port 80 -> 127.0.0.1:8080)
        ├── /            -> Static React + Vite build (dist/)
        ├── /api/*       -> Express 5 REST API (server:5000) -> PostgreSQL 16 (postgres:5432)
        └── /socket.io/* -> Socket.IO Signaling (server:5000, WebSocket upgrade)

Browser A <====== Direct P2P Audio / Video / Screen (WebRTC + STUN) ======> Browser B
```

### How WebRTC Works in Wasla

1. **Signaling:** Both peers join the same Socket.IO room (`join_room`) using the 9-digit code. When the 2nd peer joins, the server marks the room `ACTIVE` and notifies Peer 1 (`peer_joined`).
2. **SDP Handshake:** Peer 1 creates an offer (`webrtc_offer`), Peer 2 replies with an answer (`webrtc_answer`), and both exchange Trickle ICE candidates (`webrtc_ice_candidate`, queued until `remoteDescription` is set).
3. **STUN Traversal:** Uses `stun:stun.l.google.com:19302` to discover public network paths.
4. **Screen Sharing:** Uses `videoSender.replaceTrack(screenTrack)` to swap camera ↔ screen live without WebRTC renegotiation or server changes.

## Database Schema (`CallRoom`)

Defined in `server/src/prisma/contract.prisma` (Prisma 8 ORM):

| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | `String` | Primary key, generated via `@onCreate(uuid())` |
| `code` | `String` | Unique 9-digit room code |
| `status` | `CallRoomStatus` | `WAITING` (default) → `ACTIVE` → `CLOSED` |
| `createdAt` | `DateTime` | Defaults to `now()` |
| `expiresAt` | `DateTime` | 24 hours from creation |
| `endedAt` | `DateTime?` | Timestamp set when the room closes |

## API & Socket.IO Reference

### REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check (`{ status: "ok", engine: "Prisma 8", socket: "ready" }`) |
| `POST` | `/api/rooms` | Creates a new 9-digit room (`WAITING`) with 24h expiry |
| `GET` | `/api/rooms/:code` | Validates a 9-digit room (returns `404` if missing, `410` if closed/active/expired) |
| `PATCH` | `/api/rooms/:code/close` | Marks a room `CLOSED` and sets `endedAt` |

### Socket.IO Events

| Direction | Event | Payload | Purpose |
| :--- | :--- | :--- | :--- |
| Client → Server | `join_room` | `{ code }` | Validates room, enforces 2-peer cap, joins room |
| Server → Client | `room_joined` | `{ code, peersCount }` | Confirms join (`1` = waiting, `2` = connecting) |
| Server → Client | `peer_joined` | `{ socketId }` | Notifies Peer 1 to create and send the WebRTC offer |
| Bidirectional | `webrtc_offer` | `{ code, offer }` | Relays SDP offer from Peer 1 to Peer 2 |
| Bidirectional | `webrtc_answer` | `{ code, answer }` | Relays SDP answer from Peer 2 to Peer 1 |
| Bidirectional | `webrtc_ice_candidate` | `{ code, candidate }` | Relays ICE candidates between peers |
| Client → Server | `leave_room` / `disconnect` | — | Leaves room, notifies peer, closes `ACTIVE` room in DB |
| Server → Client | `peer_left` | `{ socketId }` | Notifies the remaining peer that the call ended |
| Server → Client | `room_error` | `{ message }` | Reports invalid, full, closed, or expired room errors |

## Tech Stack

- **Client (`client/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, Socket.IO Client, WebRTC API, Oxlint, Nginx
- **Server (`server/`):** Node.js 24, TypeScript, Express 5, Socket.IO 4, Zod 4, Prisma 8 ORM (`@prisma/orm-postgres`), PostgreSQL 16
- **Infrastructure:** Docker, Docker Compose

## Project Structure

```text
Wasla/
├── client/
│   ├── public/                # Custom Wasla favicon.svg & logo.svg
│   ├── src/
│   │   ├── components/        # Navbar, Lobby, CallRoom, Footer
│   │   ├── hooks/             # useWebRTC.ts (media, RTCPeerConnection, signaling, toggles)
│   │   ├── lib/               # api.ts (REST client), socket.ts (Socket.IO singleton)
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css          # Tailwind CSS v4 entry
│   ├── Dockerfile             # Multi-stage Node 24 -> Nginx Alpine build
│   └── nginx.conf             # Static serving + /api and /socket.io reverse proxy
├── server/
│   ├── src/
│   │   ├── middleware/        # validate.middleware.ts, error.middleware.ts
│   │   ├── modules/
│   │   │   ├── health/        # health.routes.ts
│   │   │   └── rooms/         # room.{routes,controller,service,repository,zod}.ts
│   │   ├── prisma/            # contract.prisma, contract.json, contract.d.ts, db.ts
│   │   ├── socket/            # socket.server.ts, socket.handlers.ts
│   │   ├── utils/             # generateRoomCode.ts, AppError.ts, asyncHandler.ts
│   │   └── server.ts          # Express + HTTP server + Socket.IO + DB entry point
│   ├── prisma.config.ts
│   └── Dockerfile             # Node 24 Alpine image with tsc check & tsx runtime
├── docker-compose.yml         # PostgreSQL 16 + Server + Client orchestration
└── README.md
```

## Getting Started

Choose either **Option 1 (Docker)** or **Option 2 (Local without Docker)**.

### Option 1: Run with Docker (Recommended)

**Prerequisites:** Docker Desktop installed and running.

1. **Create a root `.env` file** (`Wasla/.env`):

   ```env
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=wasla_db
   ```

   > If port `5432` is already used by a local PostgreSQL installation on your machine, change `127.0.0.1:5432:5432` to `127.0.0.1:5433:5432` in `docker-compose.yml`.

2. **Build and start the stack:**

   ```bash
   docker compose up --build -d
   ```

3. **Initialize the database table (first run only):**

   ```bash
   docker compose exec server npx prisma db init
   ```

4. **Open the app:** `http://localhost:8080`

**Useful Docker commands:**

```bash
docker compose ps                # Check running containers & Postgres health
docker compose logs -f server    # Follow backend logs
docker compose down              # Stop containers (keeps database volume)
docker compose down -v           # Stop containers and wipe database volume
```

---

### Option 2: Run Locally (Without Docker)

**Prerequisites:** Node.js 24+ and PostgreSQL 15+ running locally with a `wasla_db` database.

1. **Create `server/.env`:**

   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/wasla_db"
   CLIENT_URL="http://localhost:5173"
   PORT="5000"
   ```

2. **Create `client/.env`:**

   ```env
   VITE_API_URL="http://localhost:5000"
   ```

3. **Install dependencies, initialize the database, and start the backend:**

   ```bash
   cd server
   npm install
   npx prisma db init
   npm run dev
   ```

4. **In a second terminal, install dependencies and start the frontend:**

   ```bash
   cd client
   npm install
   npm run dev
   ```

5. **Open the app:** `http://localhost:5173`

---

### Test a Call

1. Open the app URL (`http://localhost:8080` with Docker, or `http://localhost:5173` locally) in **Window A**, click **Start New Call**, allow camera/mic, and copy the 9-digit room code.
2. Open the same URL in **Window B**, enter the 9-digit code, and click **Join Call**.
3. Both peers connect directly via WebRTC; ending the call closes the room so the code cannot be reused.

## Available Scripts

- **`server/`:** `npm run dev` (`tsx watch`), `npm run build` (`tsc`), `npm run contract:emit` (`prisma contract emit`)
- **`client/`:** `npm run dev` (`vite`), `npm run build` (`tsc -b && vite build`), `npm run lint` (`oxlint`), `npm run preview`

## Notes & Limitations

- **NAT Traversal:** Configured with Google's public STUN server (`stun:stun.l.google.com:19302`). Calls across strict corporate or symmetric cellular NATs require adding a **TURN** server to `ICE_SERVERS` in `client/src/hooks/useWebRTC.ts`.
- **HTTPS Requirement:** Browsers only allow `navigator.mediaDevices.getUserMedia` on `localhost` or **HTTPS** origins — production deployments must be served over HTTPS/WSS.
