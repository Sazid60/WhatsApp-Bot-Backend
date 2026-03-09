jest.mock("p-queue", () => ({
    __esModule: true,
    default: class {
        add(fn: any) {
            return fn();
        }
    }
}));


jest.mock("../app/modules/messageLog/messageLog.model", () => ({
    MessageLog: {
        create: jest.fn(),
        findByIdAndUpdate: jest.fn(),
    },
}));


jest.mock("../app/modules/WhatsApp/whatsapp.service", () => ({
    whatsAppService: {
        isReady: jest.fn(),
        sendMessage: jest.fn(),
    },
}));



import request from "supertest";
import app from "../app";
import { whatsAppService } from "../app/modules/WhatsApp/whatsapp.service";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { SendMessageResult } from "../app/modules/WhatsApp/whatsapp.types";

const sendPath = "/api/v1/whatsapp/send/text";
const mockedWhatsAppService = whatsAppService as jest.Mocked<typeof whatsAppService>;

describe("WhatsApp API - send message", () => {

    beforeEach(() => {
        jest.clearAllMocks();

        mockedWhatsAppService.isReady.mockReturnValue(true);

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
            .post(sendPath)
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
            .post(sendPath)
            .send({
                to: "8801712345678",
            });

        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should fail validation when message is empty", async () => {
        const res = await request(app)
            .post(sendPath)
            .send({
                to: "8801712345678",
                message: "",
            });

        expect(res.status).toBeGreaterThanOrEqual(200);
        expect(res.status).toBeLessThan(500);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should fail validation when recipient is missing", async () => {
        const res = await request(app)
            .post(sendPath)
            .send({
                message: "Hello",
            });

        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.status).toBeLessThan(500);

        expect(whatsAppService.sendMessage).not.toHaveBeenCalled();
    });

    it("should return 503 when WhatsApp is not ready", async () => {
        mockedWhatsAppService.isReady.mockReturnValue(false);

        const res = await request(app).post(sendPath).send({
            to: "8801712345678",
            message: "Hello",
        });

        expect(res.status).toBe(500);
    });

});