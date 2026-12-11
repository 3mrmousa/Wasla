import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import cors from "cors";
import { healthRouter } from "./modules/health/health.routes.js";
import { roomRouter } from "./modules/rooms/room.routes.js";
import { db } from "./prisma/db.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { initSocket } from "./socket/socket.server.js";

const app = express();
const server = createServer(app);

app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:5001",
  }),
);

app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/rooms", roomRouter);

app.use(errorHandler);

initSocket(server);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await db.connect();
    console.log("🟢 PostgreSQL connected successfully.");

    server.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
    });
  } catch (error: any) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
