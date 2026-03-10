/* eslint-disable no-console */
import { Client, LocalAuth, Message } from "whatsapp-web.js";
import { Server as SocketServer } from "socket.io";
import qrcode from "qrcode";
import fs from "fs/promises";
import path from "path";

import { envVars } from "../../config/env";
import PQueue from "p-queue";
import { SendMessagePayload, SendMessageResult, WhatsAppStatus } from "./whatsapp.types";
import { MessageLog } from "../messageLog/messageLog.model";
import { IMessageLog, MessageStatus } from "../messageLog/messageLog.interface";
import AppError from "../../errorHelpers/AppError";
import httpStatus from "http-status-codes";

class WhatsAppService {
    private client: Client | null = null;
    private io: SocketServer | null = null;
    private status: WhatsAppStatus = "DISCONNECTED";
    private qrDataUrl: string | null = null;
    private reconnectAttempts = 0;
    private readonly maxReconnectAttempts = 5;
    private reconnectTimer: NodeJS.Timeout | null = null;
    private readonly messageQueue = new PQueue({ concurrency: 5 });
    private autoReconnect = true;

    initialize(io: SocketServer) {
        this.io = io;
        this.autoReconnect = true;
        this.createClient();
    }

    private createClient() {
        console.log("Initializing WhatsApp client…");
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
            console.error("Client init error:", err);
            this.setStatus("DISCONNECTED");
            this.scheduleReconnect();
        });
    }

    private async removeSessionFiles() {
        const targets = [
            path.resolve(process.cwd(), envVars.WHATSAPP_SESSION_PATH),
            path.resolve(process.cwd(), ".wwebjs_auth"),
            path.resolve(process.cwd(), ".wwebjs_cache"),
        ];

        await Promise.all(
            targets.map((target) =>
                fs.rm(target, { recursive: true, force: true }).catch(() => undefined),
            ),
        );
    }

    private attachEvents() {
        if (!this.client) return;

        this.client.on("qr", async (qr: string) => {
            console.log("QR code received");
            this.setStatus("QR_READY");
            try {
                const [qrDataUrl, terminalQr] = await Promise.all([
                    qrcode.toDataURL(qr),
                    qrcode.toString(qr, { type: "terminal", small: true }),
                ]);

                this.qrDataUrl = qrDataUrl;
                this.io?.emit("whatsapp:qr", { qr: this.qrDataUrl });
                console.log("\nScan this WhatsApp QR from terminal:\n");
                console.log(terminalQr);
            } catch (err) {
                console.error("QR generation failed:", err);
            }
        });

        this.client.on("disconnected", (reason: string) => {
            console.warn("WhatsApp disconnected:", reason);
            this.setStatus("DISCONNECTED");
            this.qrDataUrl = null;
            this.io?.emit("whatsapp:disconnected", { reason });
            this.scheduleReconnect();
        });

        this.client.on("authenticated", () => {
            console.log("WhatsApp authenticated");
            this.setStatus("AUTHENTICATED");
            this.qrDataUrl = null;
            this.reconnectAttempts = 0;
        });

        this.client.on("auth_failure", (msg: string) => {
            console.error("WhatsApp auth failure:", msg);
            this.setStatus("AUTH_FAILURE");
            this.io?.emit("whatsapp:auth_failure", { message: msg });
        });

        this.client.on("ready", () => {
            console.log("WhatsApp client is READY");
            this.setStatus("READY");
            this.reconnectAttempts = 0;
        });
    }

    private scheduleReconnect() {
        if (!this.autoReconnect) return;

        if (this.reconnectTimer) {
            console.debug("Reconnect already scheduled; skipping duplicate request");
            return;
        }

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error("Max reconnect attempts reached. Giving up.");
            return;
        }

        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);
        this.reconnectAttempts++;
        console.log(`Reconnecting in ${delay / 1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null;
            if (!this.autoReconnect) return;
            this.destroyClient(true).then(() => this.createClient());
        }, delay);
    }

    private async destroyClient(clearSession = false) {
        try {
            if (this.client) {
                await this.client.destroy();
                this.client = null;
            }
        } catch {
            console.log("Failed to destroy client");
        } finally {
            if (clearSession) {
                await this.removeSessionFiles();
            }
        }
    }

    private setStatus(status: WhatsAppStatus) {
        this.status = status;
        this.io?.emit("whatsapp:status", { status });
        console.log(`WhatsApp status → ${status}`);
    }
    getStatus(): WhatsAppStatus {
        return this.status;
    }

    getQr(): string | null {
        return this.qrDataUrl;
    }

    getQrOrThrow(): string {
        if (!this.qrDataUrl) {
            throw new AppError(
                httpStatus.NOT_FOUND,
                "QR code not available. WhatsApp may already be authenticated or not yet initialised.",
            );
        }

        return this.qrDataUrl;
    }

    isReady(): boolean {
        return this.status === "READY";
    }

    private ensureReady(): void {
        if (!this.client || !this.isReady()) {
            throw new AppError(
                httpStatus.SERVICE_UNAVAILABLE,
                `WhatsApp is not ready. Current status: ${this.getStatus()}`,
            );
        }
    }

    private getErrorMessage(error: unknown): string {
        if (error instanceof Error) {
            return error.message;
        }

        return "Failed to send WhatsApp message";
    }

    private async updateLogStatus(logId: string | undefined, update: Partial<IMessageLog>): Promise<void> {
        if (!logId) return;
        await MessageLog.findByIdAndUpdate(logId, update);
    }

    async sendMessage(payload: SendMessagePayload): Promise<SendMessageResult> {
        const { to, message } = payload;
        this.ensureReady();

        const normalised = to.replace(/\D/g, "");
        const chatId = `${normalised}@c.us`;

        const logEntry = await MessageLog.create({
            to: chatId,
            message,
            status: MessageStatus.PENDING,
        } as Partial<IMessageLog>);

        const result = await this.messageQueue.add(async (): Promise<SendMessageResult> => {
            if (!this.client || !this.isReady()) {
                await this.updateLogStatus(logEntry._id, {
                    status: MessageStatus.FAILED,
                    error: "WhatsApp client not ready",
                });
                this.ensureReady();
            }

            const client = this.client;
            if (!client) {
                throw new AppError(httpStatus.SERVICE_UNAVAILABLE, "WhatsApp client is not ready");
            }

            try {
                const sentMessage: Message = await client.sendMessage(chatId, message);

                await this.updateLogStatus(logEntry._id, {
                    status: MessageStatus.SENT,
                    messageId: sentMessage.id._serialised,
                    sentAt: new Date(),
                });

                console.log(`Message sent to ${chatId}`);

                return {
                    messageId: sentMessage.id._serialised,
                    to: chatId,
                    status: "sent",
                    timestamp: new Date(),
                };
            } catch (err: unknown) {
                const errorMessage = this.getErrorMessage(err);

                await this.updateLogStatus(logEntry._id, {
                    status: MessageStatus.FAILED,
                    error: errorMessage,
                });

                if (err instanceof AppError) {
                    throw err;
                }

                throw new AppError(httpStatus.INTERNAL_SERVER_ERROR, errorMessage);
            }
        });

        return result;
    }

    async disconnect(restart = true): Promise<string | null> {
        this.autoReconnect = restart;

        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        await this.destroyClient(true);
        this.qrDataUrl = null;
        this.setStatus("DISCONNECTED");
        console.log("WhatsApp client manually disconnected");

        if (restart) {
            this.reconnectAttempts = 0;
            this.createClient();
        }

        return this.qrDataUrl;
    }

    async shutdown(): Promise<void> {
        this.autoReconnect = false;

        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        await this.destroyClient(false);
        this.qrDataUrl = null;
        this.setStatus("DISCONNECTED");
        console.log("WhatsApp service stopped for server shutdown");
    }

    getQueueStats() {
        return {
            pending: this.messageQueue.pending,
            size: this.messageQueue.size,
        };
    }
}

export const whatsAppService = new WhatsAppService();
