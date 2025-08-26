import mongoose, { Schema } from 'mongoose';
import { IExpense } from '../types';

const SplitSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amountOwed: { type: Number },
    percentage: { type: Number },
  },
  { _id: false }
);

const ExpenseSchema: Schema = new Schema(
  {
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true, default: 'USD' }, // Added currency field with default
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    splitType: {
      type: String,
      enum: ['equal', 'exact', 'percentage'],
      required: true,
    },
    splits: [SplitSchema],
    isSettlement: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Expense || mongoose.model<IExpense>('Expense', ExpenseSchema);