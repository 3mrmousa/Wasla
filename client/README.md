# Wasla Client

Frontend web application for **Wasla** — a 1-on-1 peer-to-peer WebRTC video calling and screen sharing demo built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, and **Socket.IO Client**.

> For full-stack Docker setup and architecture, see the [root README](../README.md).

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Real-Time & Media:** Native WebRTC API (`RTCPeerConnection`, `getUserMedia`, `getDisplayMedia`, `replaceTrack`) + `socket.io-client`
- **Linting:** Oxlint
- **Production Serving:** Multi-stage Docker image (`node:24-alpine` → `nginx:alpine`)

## Project Structure

```text
client/
├── public/
│   ├── favicon.svg            # Wasla SVG favicon
│   └── logo.svg               # Wasla brand mark
├── src/
│   ├── components/
│   │   ├── Navbar.tsx         # Top navigation bar + active room badge
│   │   ├── Lobby.tsx          # Create room / join via 9-digit numeric code
│   │   ├── CallRoom.tsx       # Remote video stage, local PiP preview, mic/camera/screen controls
│   │   └── Footer.tsx         # Footer with GitHub link
│   ├── hooks/
│   │   └── useWebRTC.ts       # Media capture, RTCPeerConnection, ICE queue, signaling & toggles
│   ├── lib/
│   │   ├── api.ts             # Typed fetch wrapper for /api/rooms
│   │   └── socket.ts          # Socket.IO client singleton (autoConnect: false)
│   ├── App.tsx                # Switches between Lobby and CallRoom
│   ├── main.tsx               # React 19 StrictMode mount
│   └── index.css              # Tailwind CSS v4 entry
├── Dockerfile                 # Multi-stage Vite build -> Nginx static server
├── nginx.conf                 # Serves dist/ and proxies /api/ & /socket.io/ to server:5000
└── vite.config.ts
```

## Environment Variables

Create `client/.env` for local development:

```env
VITE_API_URL="http://localhost:5000"
```

> In Docker (`docker-compose.yml`), `VITE_API_URL` is passed as an empty build `ARG` (`""`) so requests go through Nginx on the same origin (`http://localhost:8080`) with zero CORS issues.

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start Vite dev server on http://localhost:5173
npm run build    # Type-check (tsc -b) and build production bundle into dist/
npm run lint     # Run Oxlint
npm run preview  # Preview the production dist/ build locally
```

## Docker Build (Standalone)

```bash
docker build -t wasla-client .
```
