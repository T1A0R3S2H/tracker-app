import { Document, Types } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
}

export interface IGroup extends Document {
  name: string;
  members: Types.ObjectId[] | IUser[];
  currency: string; // Added currency field
}

export interface ISplit {
  user: Types.ObjectId | IUser;
  amountOwed?: number;
  percentage?: number;
}

export interface IExpense extends Document {
  description: string;
  amount: number;
  currency: string; // Added currency field
  group: Types.ObjectId | IGroup;
  paidBy: Types.ObjectId | IUser;
  splitType: 'equal' | 'exact' | 'percentage';
  splits: ISplit[];
  isSettlement?: boolean;
}

export interface ITransaction {
  from: Types.ObjectId | IUser;
  to: Types.ObjectId | IUser;
  amount: number;
  currency: string; // Added currency field
}