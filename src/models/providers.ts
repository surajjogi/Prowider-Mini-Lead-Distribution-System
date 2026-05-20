import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IProvider {
  _id: number;
  name: string;
  monthlyQuota: number;
  leadsReceivedThisMonth: number;
  lastAssignedAt: Date | null;
}
const providerSchema:Schema=new mongoose.Schema({
  _id: { type: Number, required: true },
  name: { type: String, required: true },
  monthlyQuota: { type: Number, default: 10 },
  leadsReceivedThisMonth: { type: Number, default: 0 },
  lastAssignedAt: { type: Date, default: null }
})

export const Provider: Model<IProvider> = mongoose.models.Provider || mongoose.model<IProvider>('Provider', providerSchema);
