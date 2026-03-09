export type WhatsAppStatus =
  | "INITIALIZING"
  | "QR_READY"
  | "AUTHENTICATED"
  | "READY"
  | "DISCONNECTED"
  | "AUTH_FAILURE";

export interface SendMessagePayload {
  to: string;
  message?: string;
}

export interface SendMessageResult {
  messageId: string;
  to: string;
  status: "sent" | "queued";
  timestamp: Date;
}