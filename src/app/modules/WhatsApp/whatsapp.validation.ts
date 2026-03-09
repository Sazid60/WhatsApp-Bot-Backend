import { z } from "zod";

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



export type SendTextPayload = z.infer<typeof sendTextMessageSchema>;
