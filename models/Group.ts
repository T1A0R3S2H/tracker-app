import mongoose, { Schema } from 'mongoose';
import { IGroup } from '../types';

const GroupSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    currency: { type: String, required: true, default: 'USD' }, // Added currency field with default
  },
  { timestamps: true }
);

export default mongoose.models.Group || mongoose.model<IGroup>('Group', GroupSchema);