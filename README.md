# Wasla

A hands-on demo project built to explore and learn how **WebRTC** works under the hood — covering 1-on-1 peer-to-peer video/audio calling, Socket.IO signaling, STUN/ICE negotiation, and live screen sharing via `RTCRtpSender.replaceTrack()`.

> Built as a learning & exploration project for WebRTC fundamentals.

## Features

- **Temporary 9-digit rooms** — Create a room with one click (no accounts required) and share the 9-digit code.
- **One-time-use rooms** — Rooms transition `WAITING` → `ACTIVE` → `CLOSED` in PostgreSQL and close automatically once an active call ends (plus a 24-hour expiration TTL for unused rooms).
- **Direct P2P audio & video** — Media streams directly between browsers via native WebRTC APIs while Node.js + Socket.IO handle signaling only.
- **In-call controls** — Mute/unmute mic, toggle camera, and toggle screen sharing (mutually exclusive with camera, with automatic restore when stopping from the browser's built-in sharing bar).

## Tech Stack

- **Client (`client/`):** React 19, TypeScript, Vite, Tailwind CSS v4, Socket.IO Client, WebRTC API
- **Server (`server/`):** Node.js, Express 5, Socket.IO, Zod, Prisma 8 ORM, PostgreSQL

## Project Structure

```text
Wasla/
├── client/           # React + Vite frontend & WebRTC hook (useWebRTC)
├── server/           # Express REST API, Socket.IO signaling & Prisma 8 ORM
├── WEBRTC_GUIDE.md   # Deep-dive architecture & WebRTC reference
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+

### 1. Configure environment variables

Create `server/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/wasla_db"
CLIENT_URL="http://localhost:5173"
PORT="5000"
```

Create `client/.env`:

```env
VITE_API_URL="http://localhost:5000"
```

### 2. Install dependencies & run

```bash
# Terminal 1 — Backend
cd server
npm install
npm run dev

# Terminal 2 — Frontend
cd client
npm install
npm run dev
```

### 3. Test a call locally

1. Open `http://localhost:5173` in **Window A**, click **Start New Call**, allow camera/mic, and copy the 9-digit code.
2. Open `http://localhost:5173` in **Window B**, enter the 9-digit code, and click **Join Call**.
3. Both peers connect directly via WebRTC; ending the call closes the room so the code cannot be reused.

## Architecture Deep Dive

For a full walkthrough of WebRTC concepts (SDP, STUN/TURN, Trickle ICE), Socket.IO events, database lifecycle, and client/server code structure, see [WEBRTC_GUIDE.md](./WEBRTC_GUIDE.md).

