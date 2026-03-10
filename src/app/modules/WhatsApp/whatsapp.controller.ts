import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { whatsAppService } from "./whatsapp.service";

export const WhatsAppController = {
  getStatus: catchAsync(async (_req: Request, res: Response) => {
    const status = whatsAppService.getStatus();
    const qr = whatsAppService.getQr();
    const queueStats = whatsAppService.getQueueStats();

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "WhatsApp status retrieved",
      data: { status, qr, queueStats },
    });
  }),

  getQr: catchAsync(async (_req: Request, res: Response) => {
    const qr = whatsAppService.getQrOrThrow();

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "QR code retrieved",
      data: { qr },
    });
  }),

  sendTextMessage: catchAsync(async (req: Request, res: Response) => {
    const { to, message } = req.body;

    const result = await whatsAppService.sendMessage({ to, message });

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "Text message sent successfully",
      data: result,
    });
  }),

  disconnect: catchAsync(async (_req: Request, res: Response) => {
    await whatsAppService.disconnect();
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "WhatsApp client disconnected",
      data: null,
    });
  }),
};
