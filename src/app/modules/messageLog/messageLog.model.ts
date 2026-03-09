import { Schema, model } from "mongoose";
import { IMessageLog, MessageStatus } from "./messageLog.interface";

const MessageLogSchema = new Schema<IMessageLog>(
  {
    to: { type: String, required: true, index: true },
    message: { type: String, default: "" },
    status: {
      type: String,
      enum: Object.values(MessageStatus),
      default: MessageStatus.PENDING,
      index: true,
    },
    messageId: { type: String, default: null },
    error: { type: String, default: null },
    sentAt: { type: Date, default: null },
  },
  { timestamps: true }
);


MessageLogSchema.index({ createdAt: -1 });

export const MessageLog = model<IMessageLog>("MessageLog", MessageLogSchema);
