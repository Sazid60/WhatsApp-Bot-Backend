
import request from "supertest";
import app from "../app";
import { whatsAppService } from "../app/modules/WhatsApp/whatsapp.service";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { SendMessageResult } from "../app/modules/WhatsApp/whatsapp.types";
import AppError from "../app/errorHelpers/AppError";
import httpStatus from "http-status-codes";



const mockedWhatsAppService = whatsAppService as jest.Mocked<typeof whatsAppService>;

jest.mock("p-queue", () => ({
    __esModule: true,
    default: class {
        add(fn: any) {
            return fn();
        }
    }
}));



jest.mock("../app/modules/WhatsApp/whatsapp.service", () => ({
    whatsAppService: {
        isReady: jest.fn(),
        sendMessage: jest.fn(),
        getStatus: jest.fn(),
        getQr: jest.fn(),
        getQrOrThrow: jest.fn(),
        getQueueStats: jest.fn(),
        disconnect: jest.fn(),
    },
}));

describe("WhatsApp API - send message", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        mockedWhatsAppService.isReady.mockReturnValue(true);
        mockedWhatsAppService.getStatus.mockReturnValue("READY");
        mockedWhatsAppService.getQr.mockReturnValue("data:image/png;base64,abc123");
        mockedWhatsAppService.getQrOrThrow.mockReturnValue("data:image/png;base64,abc123");
        mockedWhatsAppService.getQueueStats.mockReturnValue({ pending: 0, size: 0 });
        mockedWhatsAppService.disconnect.mockResolvedValue(null);

        const mockResult: SendMessageResult = {
            messageId: "msg_123",
            to: "8801712345678",
            status: "sent",
            timestamp: new Date(),
        };

        mockedWhatsAppService.sendMessage.mockResolvedValue(mockResult);
    });

    it("should send a text message successfully (valid payload)", async () => {
        const res = await request(app)
            .post("/api/v1/whatsapp/send/text")
            .send({
                to: "8801712345678",
                message: "Hello from test",
            });

        expect([200, 201]).toContain(res.status);

        expect(whatsAppService.sendMessage).toHaveBeenCalledWith({
            to: "8801712345678",
            message: "Hello from test",
        });
    });

    it("should fail validation when message is missing", async () => {
        const res = await request(app)
            .post("/api/v1/whatsapp/send/text")
            .send({
                to: "8801712345678",
            });

        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should fail validation when message is empty", async () => {
        const res = await request(app)
            .post("/api/v1/whatsapp/send/text")
            .send({
                to: "8801712345678",
                message: "",
            });

        expect(res.status).toBe(400);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should fail validation when recipient is missing", async () => {
        const res = await request(app)
            .post("/api/v1/whatsapp/send/text")
            .send({
                message: "Hello",
            });

        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should return 503 when WhatsApp is not ready", async () => {
        mockedWhatsAppService.sendMessage.mockRejectedValueOnce(
            new AppError(
                httpStatus.SERVICE_UNAVAILABLE,
                "WhatsApp is not ready. Current status: DISCONNECTED",
            ),
        );

        const res = await request(app).post("/api/v1/whatsapp/send/text").send({
            to: "8801712345678",
            message: "Hello",
        });

        expect(res.status).toBe(503);
        expect(whatsAppService.sendMessage).toHaveBeenCalledTimes(1);
    });

    it("should return 500 when sendMessage throws", async () => {
        mockedWhatsAppService.sendMessage.mockRejectedValueOnce(new Error("send failed"));

        const res = await request(app)
            .post("/api/v1/whatsapp/send/text")
            .send({
                to: "8801712345678",
                message: "Hello from test",
            });

        expect(res.status).toBe(500);
    });

    it("should get WhatsApp status", async () => {
        mockedWhatsAppService.getStatus.mockReturnValue("READY");
        mockedWhatsAppService.getQr.mockReturnValue("data:image/png;base64,abc123");
        mockedWhatsAppService.getQueueStats.mockReturnValue({ pending: 2, size: 5 });

        const res = await request(app).get("/api/v1/whatsapp/status");

        expect(res.status).toBe(200);
        expect(res.body?.success).toBe(true);
        expect(res.body?.data?.status).toBe("READY");
        expect(res.body?.data?.queueStats).toEqual({ pending: 2, size: 5 });
    });

    it("should get QR when available", async () => {
        mockedWhatsAppService.getQrOrThrow.mockReturnValue("data:image/png;base64,abc123");

        const res = await request(app).get("/api/v1/whatsapp/qr");

        expect(res.status).toBe(200);
        expect(res.body?.success).toBe(true);
        expect(res.body?.data?.qr).toContain("data:image/png");
    });

    it("should return 404 when QR is not available", async () => {
        mockedWhatsAppService.getQrOrThrow.mockImplementation(() => {
            throw new AppError(
                httpStatus.NOT_FOUND,
                "QR code not available. WhatsApp may already be authenticated or not yet initialised.",
            );
        });

        const res = await request(app).get("/api/v1/whatsapp/qr");

        expect(res.status).toBe(404);
        expect(res.body?.success).toBe(false);
    });

    it("should disconnect WhatsApp client", async () => {
        const res = await request(app).delete("/api/v1/whatsapp/disconnect");

        expect(res.status).toBe(200);
        expect(res.body?.success).toBe(true);
        expect(whatsAppService.disconnect).toHaveBeenCalledTimes(1);
    });



    it("should enforce rate limiting for send endpoint", async () => {
        const payload = {
            to: "8801712345678",
            message: "Hello from test",
        };

        const responses = await Promise.all(
            Array.from({ length: 22 }).map(() => request(app).post("/api/v1/whatsapp/send/text").send(payload)),
        );

        const tooManyRequestsCount = responses.filter((r) => r.status === 429).length;
        expect(tooManyRequestsCount).toBeGreaterThan(0);
    });

});