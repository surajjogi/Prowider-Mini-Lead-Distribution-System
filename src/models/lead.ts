import mongoose,{Document,Model,Schema} from 'mongoose'

export interface ILead extends Document {
  name: string;
  phone: string;
  city: string;
  serviceId: number;
  assignedProviders: number[];
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema:Schema=new mongoose.Schema({
    name:{type:String,required:true},
    phone:{type:String,required:true},
    city:{type:String,required:true},
    serviceId:{type:Number,required:true},
    assignedProviders:[{ type:Number, ref: 'Provider' }],

},{timestamps:true});

leadSchema.index({phone:1,serviceId:1},{unique:true})

export const Lead: Model<ILead> = mongoose.models.Lead || mongoose.model<ILead>('Lead', leadSchema);