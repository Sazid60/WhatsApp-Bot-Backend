import { Router } from "express";
import { WhatsAppController } from "./whatsapp.controller";
import { whatsAppRateLimiter } from "../../middlewares/rateLimiter";
import { validateRequest } from "../../middlewares/validateRequest";
import { sendTextMessageSchema } from "./whatsapp.validation";


const router = Router();

router.get("/status", WhatsAppController.getStatus);
router.get("/qr", WhatsAppController.getQr);

router.post(
  "/send/text",
  whatsAppRateLimiter,
  validateRequest(sendTextMessageSchema),
  WhatsAppController.sendTextMessage
);

router.delete("/disconnect", WhatsAppController.disconnect);
router.get("/logs",  WhatsAppController.getLogs);

export const WhatsAppRoutes = router;
