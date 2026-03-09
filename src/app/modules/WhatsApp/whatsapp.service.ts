/* eslint-disable no-console */
import { Client, LocalAuth, MessageMedia, Message } from "whatsapp-web.js";
import { Server as SocketServer } from "socket.io";
import qrcode from "qrcode";

import { envVars } from "../../config/env";
import PQueue from "p-queue";
import { SendMessagePayload, SendMessageResult, WhatsAppStatus } from "./whatsapp.types";
import { MessageLog } from "../messageLog/messageLog.model";
import { IMessageLog, MessageStatus } from "../messageLog/messageLog.interface";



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

  
}

export const whatsAppService = new WhatsAppService();
