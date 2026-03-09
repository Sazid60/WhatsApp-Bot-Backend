/* eslint-disable no-console */
import { Client, LocalAuth, MessageMedia, Message } from "whatsapp-web.js";
import { Server as SocketServer } from "socket.io";
import qrcode from "qrcode";
import fs from "fs/promises";
import path from "path";

import { envVars } from "../../config/env";
import PQueue from "p-queue";
import { WhatsAppStatus } from "./whatsapp.types";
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
    private autoReconnect = true;

    initialize(io: SocketServer) {
        this.io = io;
        this.autoReconnect = true;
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
            logger.info("QR code received");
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
                logger.error("QR generation failed:", err);
            }
        });

        this.client.on("disconnected", (reason: string) => {
            logger.warn("WhatsApp disconnected:", reason);
            this.setStatus("DISCONNECTED");
            this.qrDataUrl = null;
            this.io?.emit("whatsapp:disconnected", { reason });
            this.scheduleReconnect();
        });

        this.client.on("authenticated", () => {
            logger.info("WhatsApp authenticated");
            this.setStatus("AUTHENTICATED");
            this.qrDataUrl = null;
            this.reconnectAttempts = 0;
        });

        this.client.on("auth_failure", (msg: string) => {
            logger.error("WhatsApp auth failure:", msg);
            this.setStatus("AUTH_FAILURE");
            this.io?.emit("whatsapp:auth_failure", { message: msg });
        });

        this.client.on("ready", () => {
            logger.info("WhatsApp client is READY");
            this.setStatus("READY");
            this.reconnectAttempts = 0;
        });
    }

    private scheduleReconnect() {
        if (!this.autoReconnect) return;

        if (this.reconnectTimer) {
            logger.debug("Reconnect already scheduled; skipping duplicate request");
            return;
        }

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            logger.error("Max reconnect attempts reached. Giving up.");
            return;
        }

        const delay = Math.min(1000 * 2 ** this.reconnectAttempts, 30000);
        this.reconnectAttempts++;
        logger.info(`Reconnecting in ${delay / 1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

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
        logger.info(`WhatsApp status → ${status}`);
    }
    getStatus(): WhatsAppStatus {
        return this.status;
    }

    getQr(): string | null {
        return this.qrDataUrl;
    }

    isReady(): boolean {
        return this.status === "READY";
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
        logger.info("WhatsApp client manually disconnected");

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
        logger.info("WhatsApp service stopped for server shutdown");
    }

    getQueueStats() {
        return {
            pending: this.messageQueue.pending,
            size: this.messageQueue.size,
        };
    }
}

export const whatsAppService = new WhatsAppService();
