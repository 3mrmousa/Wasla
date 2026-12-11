import type { Server, Socket } from "socket.io";
import * as roomRepository from "../modules/rooms/room.repository.js";

export const registerSocketHandlers = (io: Server, socket: Socket) => {
  socket.on("join_room", async ({ code }: { code: string }) => {
    try {
      const room = await roomRepository.findByCode(code);

      if (!room || room.endedAt || room.status === "CLOSED") {
        socket.emit("room_error", { message: "Room is invalid or closed" });
        return;
      }

      if (room.expiresAt < new Date()) {
        socket.emit("room_error", { message: "Room has expired" });
        return;
      }

      const roomSize = io.sockets.adapter.rooms.get(code)?.size ?? 0;

      if (roomSize >= 2) {
        socket.emit("room_error", { message: "Room is full" });
        return;
      }

      await socket.join(code);
      socket.data.roomCode = code;
      socket.emit("room_joined", { code, peersCount: roomSize + 1 });

      if (roomSize === 1) {
        await roomRepository.updateStatus({ code, status: "ACTIVE" });
        socket.to(code).emit("peer_joined", { socketId: socket.id });
      }
    } catch {
      socket.emit("room_error", { message: "Failed to join room" });
    }
  });

  socket.on("webrtc_offer", ({ code, offer }) => {
    if (socket.data.roomCode !== code) return;
    socket.to(code).emit("webrtc_offer", { offer, from: socket.id });
  });

  socket.on("webrtc_answer", ({ code, answer }) => {
    if (socket.data.roomCode !== code) return;
    socket.to(code).emit("webrtc_answer", { answer, from: socket.id });
  });

  socket.on("webrtc_ice_candidate", ({ code, candidate }) => {
    if (socket.data.roomCode !== code) return;
    socket
      .to(code)
      .emit("webrtc_ice_candidate", { candidate, from: socket.id });
  });

  const handleLeave = async () => {
    const code = socket.data.roomCode as string | undefined;
    if (!code) return;

    socket.data.roomCode = undefined;
    await socket.leave(code);

    socket.to(code).emit("peer_left", { socketId: socket.id });

    try {
      const room = await roomRepository.findByCode(code);
      if (room && room.status === "ACTIVE") {
        await roomRepository.closeRoom({ code });
      }
    } catch {}
  };

  socket.on("leave_room", handleLeave);
  socket.on("disconnect", handleLeave);
};
