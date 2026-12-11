import { db } from "../../prisma/db.js";

export const createRoom = async (data: { code: string; expiresAt: Date }) => {
  return db.orm.public.CallRoom.create({
    code: data.code,
    expiresAt: data.expiresAt,
  });
};

export const updateStatus = async (data: {
  code: string;
  status: "WAITING" | "ACTIVE" | "CLOSED";
}) => {
  return db.orm.public.CallRoom.where({ code: data.code }).update({
    status: data.status,
  });
};

export const findByCode = async (code: string) => {
  return db.orm.public.CallRoom.where({ code }).first();
};

export const closeRoom = async (data: { code: string }) => {
  return db.orm.public.CallRoom.where({ code: data.code }).update({
    status: "CLOSED",
    endedAt: new Date(),
  });
};
