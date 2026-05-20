import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IService {
  _id: number;
  name: string;
}

 const serviceSchema: Schema = new mongoose.Schema({
  _id: { type: Number, required: true },
  name: { type: String, required: true },
});

export const Service: Model<IService> = mongoose.models.Service || mongoose.model<IService>('Service', serviceSchema);
