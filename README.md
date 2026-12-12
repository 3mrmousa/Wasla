# Wasla

A hands-on demo project built to explore and learn **WebRTC** and **Docker** under the hood — featuring 1-on-1 peer-to-peer video/audio calling, Socket.IO signaling, STUN/ICE negotiation, live screen sharing via `RTCRtpSender.replaceTrack()`, and full **Docker Compose** containerization behind an Nginx reverse proxy.

> Built as a learning & exploration project for WebRTC and Docker fundamentals.

## Features

- **Temporary 9-digit rooms** — Create a call room with one click (no accounts required) and share the 9-digit code.
- **One-time-use rooms** — Rooms transition `WAITING` → `ACTIVE` → `CLOSED` in PostgreSQL and close permanently once an active call ends (with a 24-hour expiration TTL for unused rooms).
- **Direct P2P audio & video** — Media streams directly between browsers via native WebRTC APIs while Express + Socket.IO handle room state and signaling only.
- **In-call controls** — Mute/unmute mic, toggle camera, and toggle screen sharing (mutually exclusive with camera, automatically restoring the camera when stopping from the browser's built-in sharing bar).
- **One-command Docker stack** — Runs PostgreSQL 16, Node.js/Express/Socket.IO, and React/Nginx together on `http://localhost:8080` with same-origin routing (no CORS issues).

## Architecture

```text
Browser (http://localhost:8080)
  └── Nginx (client container)
        ├── /            -> Static React + Vite build (dist/)
        ├── /api/*       -> Express 5 REST API (server:5000) -> PostgreSQL 16 (postgres:5432)
        └── /socket.io/* -> Socket.IO Signaling (server:5000, WebSocket upgrade)

Browser A <====== Direct P2P Audio / Video / Screen (WebRTC + STUN) ======> Browser B
```

### API & Signaling Overview

- **REST API (`/api/rooms`, `/api/health`)**
  - `GET /api/health` — Health check
  - `POST /api/rooms` — Create a new 9-digit room (`WAITING`)
  - `GET /api/rooms/:code` — Validate room availability before joining
  - `PATCH /api/rooms/:code/close` — Manually close a room (`CLOSED`)
- **Socket.IO Events**
  - `join_room` / `room_joined` / `peer_joined` / `room_error`
  - `webrtc_offer` / `webrtc_answer` / `webrtc_ice_candidate`
  - `leave_room` / `disconnect` / `peer_left`

## Tech Stack

- **Client (`client/`):** React 19, TypeScript, Vite, Tailwind CSS v4, Socket.IO Client, WebRTC API, Nginx
- **Server (`server/`):** Node.js 24, Express 5, Socket.IO, Zod, Prisma 8 ORM, PostgreSQL 16
- **Infrastructure:** Docker, Docker Compose

## Project Structure

```text
Wasla/
├── client/                # React + Vite frontend, useWebRTC hook, Nginx config & Dockerfile
├── server/                # Express REST API, Socket.IO signaling, Prisma 8 ORM & Dockerfile
├── docker-compose.yml     # Full stack orchestration (PostgreSQL + Server + Client)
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
