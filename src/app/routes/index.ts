import { Router } from "express";

import { WhatsAppRoutes } from "../modules/WhatsApp/whatsapp.routes";

export const router = Router();

const moduleRoutes = [
  { path: "/whatsapp", route: WhatsAppRoutes },
];

moduleRoutes.forEach((module) => {
  router.use(module.path, module.route);
});
