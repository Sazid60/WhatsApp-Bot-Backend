export enum MessageStatus {
  PENDING = "PENDING",
  SENT = "SENT",
  FAILED = "FAILED",
}

export interface IMessageLog {
  _id?: string;
  to: string;
  message: string;
  status: MessageStatus;
  messageId: string | null;
  error: string | null;
  sentAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
