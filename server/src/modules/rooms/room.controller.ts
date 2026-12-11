import type { Request, Response } from "express";
import * as roomService from "./room.service.js";
import asyncHandler from "../../utils/error/asyncHandler.js";
import { roomCodeInput } from "./room.zod.js";

export const createRoom = asyncHandler(async (_req: Request, res: Response) => {
  const result = await roomService.createRoom();
  res.status(200).json({ status: true, message: "Room created successfully", data: result });
});

export const getRoomByCode = asyncHandler(
  async (req: Request, res: Response) => {
    const { code } = req.params as roomCodeInput;
    const result = await roomService.getRoomByCode(code);
    res.status(200).json({ status: true, message: "Room found successfully", data: result });
  },
);

export const closeRoom = asyncHandler(async (req: Request, res: Response) => {
  const { code } = req.params as roomCodeInput;
  const result = await roomService.closeRoom(code);
  res.status(200).json({ status: true, message: "Room closed successfully", data: result });
});
