import crypto from "node:crypto";

const generateRoomCode = (): string => {
  return crypto.randomInt(100_000_000, 1_000_000_000).toString();
};

export default generateRoomCode;
