/* eslint-disable no-console */
import { Client, LocalAuth, MessageMedia, Message } from "whatsapp-web.js";
import { Server as SocketServer } from "socket.io";
import qrcode from "qrcode";

import { envVars } from "../../config/env";
import PQueue from "p-queue";
import { SendMessagePayload, SendMessageResult, WhatsAppStatus } from "./whatsapp.types";
import { MessageLog } from "../messageLog/messageLog.model";
import { IMessageLog, MessageStatus } from "../messageLog/messageLog.interface";
import { logger } from "../../config/logger";



class WhatsAppService {
    private client: Client | null = null;
    private io: SocketServer | null = null;
    private status: WhatsAppStatus = "DISCONNECTED";
    private qrDataUrl: string | null = null;
    private reconnectAttempts = 0;
    private readonly maxReconnectAttempts = 5;
    private reconnectTimer: NodeJS.Timeout | null = null;
    private messageQueue = new PQueue({ concurrency: 5 });

    initialize(io: SocketServer) {
        this.io = io;
        this.createClient();
    }


    private createClient() {
        logger.info("Initializing WhatsApp client…");
        this.setStatus("INITIALIZING");

        this.client = new Client({
            authStrategy: new LocalAuth({
                dataPath: envVars.WHATSAPP_SESSION_PATH,
                clientId: "whatsapp-main",
            }),
            puppeteer: {
                headless: true,
                args: [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--disable-dev-shm-usage",
                    "--disable-accelerated-2d-canvas",
                    "--no-first-run",
                    "--no-zygote",
                    "--disable-gpu",
                ],
            },
        });

        this.attachEvents();
        this.client.initialize().catch((err) => {
            logger.error("Client init error:", err);
            this.setStatus("DISCONNECTED");
            this.scheduleReconnect();
        });
    }

}

export const whatsAppService = new WhatsAppService();
