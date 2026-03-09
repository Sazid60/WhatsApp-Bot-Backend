import { Router } from "express";
import { WhatsAppController } from "./whatsapp.controller";


const router = Router();

router.get("/status", WhatsAppController.getStatus);
router.get("/qr", WhatsAppController.getQr);

router.get("/logs",  WhatsAppController.getLogs);

export const WhatsAppRoutes = router;
