import mongoose, { Document, Model, Schema } from 'mongoose';


export interface IWebhookEvent extends Document {
  eventId: string;
  processedAt: Date;
}

const webhookEventSchema: Schema = new mongoose.Schema({
  eventId: { type: String, unique: true, required: true },
  processedAt: { type: Date, default: Date.now }
});

export const WebhookEvent: Model<IWebhookEvent> = mongoose.models.WebhookEvent || mongoose.model<IWebhookEvent>('WebhookEvent', webhookEventSchema);
