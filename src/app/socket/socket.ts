import { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";
import { envVars } from "../config/env";
import { whatsAppService } from "../modules/WhatsApp/whatsapp.service";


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
    console.log(`Socket connected: ${socket.id}`);
    socket.emit("whatsapp:status", { status: whatsAppService.getStatus() });
    const currentQr = whatsAppService.getQr();
    if (currentQr) {
      socket.emit("whatsapp:qr", { qr: currentQr });
    }
    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
    socket.on("whatsapp:request_status", () => {
      socket.emit("whatsapp:status", { status: whatsAppService.getStatus() });
      const qr = whatsAppService.getQr();
      if (qr) socket.emit("whatsapp:qr", { qr });
    });
  });

  whatsAppService.initialize(io);

  console.log("Socket.IO initialised");
  return io;
};

export const getIo = (): SocketServer => {
  if (!io) throw new Error("Socket.IO not initialised");
  return io;
};
