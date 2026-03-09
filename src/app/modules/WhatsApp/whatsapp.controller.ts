import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { whatsAppService } from "./whatsapp.service";
import AppError from "../../errorHelpers/AppError";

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
    const qr = whatsAppService.getQr();
    if (!qr) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        "QR code not available. WhatsApp may already be authenticated or not yet initialised."
      );
    }
    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: "QR code retrieved",
      data: { qr },
    });
  }),


};
