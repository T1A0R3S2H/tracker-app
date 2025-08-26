import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/db/connect';
import Group from '../../../../models/Group';
import Expense from '../../../../models/Expense';
import { Types } from 'mongoose';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  const { groupId } = req.query;

  if (req.method === 'POST') {
    try {
      const { from, to, amount } = req.body;

      if (!from || !to || !amount) {
        return res.status(400).json({
          success: false,
          message: 'From user ID, to user ID, and amount are required',
        });
      }

      // Find the group
      // After finding the group and before creating the settlement
      const group = await Group.findById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }
      
      // Add currency validation (use group's currency for settlements)
      const currency = group.currency || 'USD';

      // Ensure both users are members of the group
      if (!group.members.some((member: Types.ObjectId) => member.toString() === from) ||
          !group.members.some((member: Types.ObjectId) => member.toString() === to)) {
        return res.status(400).json({ success: false, message: 'Both users must be members of the group' });
      }

      // Calculate current balance between these users
      const expenses = await Expense.find({ group: groupId })
        .populate('paidBy')
        .populate('splits.user');

      let currentBalance = 0;

      expenses.forEach((expense) => {
        const payerId = expense.paidBy._id.toString();

        // If payer is 'to' and there's a split for 'from'
        if (payerId === to) {
          const fromSplit = expense.splits.find((split: { user: { _id: Types.ObjectId } }) => split.user._id.toString() === from);
          if (fromSplit) {
            currentBalance += fromSplit.amountOwed || 0;
          }
        }

        // If payer is 'from' and there's a split for 'to'
        if (payerId === from) {
          const toSplit = expense.splits.find((split: { user: { _id: Types.ObjectId } }) => split.user._id.toString() === to);
          if (toSplit) {
            currentBalance -= toSplit.amountOwed || 0;
          }
        }
      });

      // Validate settlement amount
      if (amount > currentBalance) {
        return res.status(400).json({
          success: false,
          message: `Settlement amount (${amount}) exceeds current balance (${currentBalance})`,
        });
      }

      // Create a settlement expense
      // When creating the settlement expense, include the currency
      const settlementExpense = await Expense.create({
        description: `Settlement payment from ${from} to ${to}`,
        amount,
        currency, // Add currency field
        group: groupId,
        paidBy: from,
        splitType: 'exact',
        splits: [{ user: to, amountOwed: amount }],
        isSettlement: true,
      });

      // Populate the expense for the response
      const populatedExpense = await Expense.findById(settlementExpense._id)
        .populate('paidBy')
        .populate('group')
        .populate('splits.user');

      return res.status(201).json({ success: true, data: populatedExpense });
    } catch (error) {
      console.error('Error settling debt:', error);
      return res.status(500).json({ success: false, message: 'Error settling debt', error });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}