import { Server as HttpServer } from "http";

import { Server as SocketServer } from "socket.io";
import { envVars } from "../config/env";

let io: SocketServer | null = null;

export const initSocket = (httpServer: HttpServer): SocketServer => {
    io = new SocketServer(httpServer, {
        cors: {
            origin: envVars.FRONTEND_URL,
            methods: ["GET", "POST"],
            credentials: true,
        },
        transports: ["websocket", "polling"],
    });

    io.on("connection", (socket) => {
        // Handle socket events here
        // 1. Listen for events from the client
        // 2. Emit events to the client
        // 3. Handle disconnections

    });

    // whatsapp connection with io

    return io;
}


export const getIo = (): SocketServer => {
  if (!io) throw new Error("Socket.IO not initialised");
  return io;
};