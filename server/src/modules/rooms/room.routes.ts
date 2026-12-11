import { Router } from "express";
import { closeRoom, createRoom, getRoomByCode } from "./room.controller.js";
import { validate } from "../../middleware/validate.middleware.js";
import { roomCodeSchema } from "./room.zod.js";

export const roomRouter = Router();

roomRouter.post("/", createRoom);
roomRouter.get("/:code", validate(roomCodeSchema), getRoomByCode);
roomRouter.patch("/:code/close", validate(roomCodeSchema), closeRoom);
