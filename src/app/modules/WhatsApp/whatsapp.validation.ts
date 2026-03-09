import { z } from "zod";

// ── Send Text ──────────────────────────────────────────────────────────────

export const sendTextMessageSchema = z.object({
  to: z
    .string({ error: "Recipient phone number is required" })
    .min(7, { error: "Phone number too short" })
    .regex(/^\+?[\d\s\-()]{7,20}$/, {
      error: "Invalid phone number format. Use international format e.g. +8801XXXXXXXXX",
    }),
  message: z
    .string({ error: "Message text is required" })
    .min(1, { error: "Message cannot be empty" })
    .max(4096, { error: "Message too long (max 4096 chars)" }),
});

// ── Send Media (multipart/form-data) ──────────────────────────────────────

export const sendMediaMessageSchema = z.object({
  to: z
    .string({ error: "Recipient phone number is required" })
    .min(7, { error: "Phone number too short" })
    .regex(/^\+?[\d\s\-()]{7,20}$/, {
      error: "Invalid phone number format",
    }),
  caption: z
    .string()
    .max(1024, { error: "Caption too long (max 1024 chars)" })
    .optional(),
});

// ── Send Base64 Media ─────────────────────────────────────────────────────

export const sendBase64MediaSchema = z.object({
  to: z
    .string({ error: "Recipient phone number is required" })
    .min(7, { error: "Phone number too short" })
    .regex(/^\+?[\d\s\-()]{7,20}$/, {
      error: "Invalid phone number format",
    }),
  mediaBase64: z.string({ error: "Base64 encoded media is required" }).min(1),
  mediaType: z.string({ error: "MIME type is required e.g. image/jpeg" }).min(1),
  mediaFilename: z.string({ error: "Filename is required" }).min(1),
  caption: z.string().max(1024).optional(),
});

export type SendTextPayload = z.infer<typeof sendTextMessageSchema>;
export type SendMediaPayload = z.infer<typeof sendMediaMessageSchema>;
export type SendBase64Payload = z.infer<typeof sendBase64MediaSchema>;
