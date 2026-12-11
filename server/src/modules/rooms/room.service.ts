import generateRoomCode from "../../utils/code/generateRoomCode.js";
import AppError from "../../utils/error/AppError.js";
import * as roomRepository from "./room.repository.js";

export const createRoom = async () => {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateRoomCode();
    try {
      return await roomRepository.createRoom({ code, expiresAt });
    } catch (err: any) {
      if (err?.code === "23505") continue;
      throw err;
    }
  }

  throw new AppError("Could not generate a unique room code", 500);
};

export const getRoomByCode = async (code: string) => {
  const room = await roomRepository.findByCode(code);
  if (!room) {
    throw new AppError("No room found with this code ", 404);
  }

  if (room.endedAt || room.status === "CLOSED") {
    throw new AppError("Room has ended", 410);
  }
  if (room.status === "ACTIVE") {
    throw new AppError("Room is full", 410);
  }

  if (room.expiresAt < new Date()) {
    throw new AppError("Room has expired", 410);
  }

  return room;
};

export const closeRoom = async (code: string) => {
  const room = await roomRepository.findByCode(code);
  if (!room) {
    throw new AppError("No room found with this code", 404);
  }

  if (room.endedAt || room.status === "CLOSED") {
    throw new AppError("Room has already ended", 410);
  }

  return roomRepository.closeRoom({ code });
};
