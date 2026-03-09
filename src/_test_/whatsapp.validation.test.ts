import { describe, it, expect } from "@jest/globals";
import { sendTextMessageSchema } from "../app/modules/WhatsApp/whatsapp.validation";

describe("WhatsApp validation schema", () => {
  it("accepts valid payload", () => {
    const result = sendTextMessageSchema.safeParse({
      to: "8801712345678",
      message: "Hello",
    });

    expect(result.success).toBe(true);
  });

  it("rejects empty message", () => {
    const result = sendTextMessageSchema.safeParse({
      to: "8801712345678",
      message: "", 
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing message", () => {
    const result = sendTextMessageSchema.safeParse({
      to: "8801712345678",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid phone number", () => {
    const result = sendTextMessageSchema.safeParse({
      to: "abc123",
      message: "Hello",
    });

    expect(result.success).toBe(false);
  });

  it("rejects message longer than 4096 characters", () => {
    const result = sendTextMessageSchema.safeParse({
      to: "8801712345678",
      message: "a".repeat(5000),
    });

    expect(result.success).toBe(false);
  });
});