import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/db/connect';
import Group from '../../../../models/Group';
import Expense from '../../../../models/Expense';
import { Types } from 'mongoose';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  const { groupId } = req.query;

  if (req.method === 'GET') {
    try {
      // Find the group
      const group = await Group.findById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }

      // Get all expenses for the group
      const expenses = await Expense.find({ group: groupId })
        .populate('paidBy')
        .populate('splits.user');

      // Calculate balances
      const balances: Record<string, Record<string, number>> = {};

      // Initialize balances for all members
      group.members.forEach((memberId: Types.ObjectId) => {
        balances[memberId.toString()] = {};
        group.members.forEach((otherMemberId: Types.ObjectId) => {
          if (memberId.toString() !== otherMemberId.toString()) {
            balances[memberId.toString()][otherMemberId.toString()] = 0;
          }
        });
      });

      // Calculate balances from expenses
      expenses.forEach((expense) => {
        const payerId = expense.paidBy._id.toString();

        expense.splits.forEach((split: { user: { _id: Types.ObjectId }, amountOwed: number }) => {
          const owerId = split.user._id.toString();
          const amountOwed = split.amountOwed || 0;

          if (payerId !== owerId && amountOwed > 0) {
            // Ower owes payer
            if (!balances[owerId][payerId]) {
              balances[owerId][payerId] = 0;
            }
            balances[owerId][payerId] += amountOwed;

            // Reduce any existing debt in the opposite direction
            if (balances[payerId][owerId] > 0) {
              const reduction = Math.min(balances[payerId][owerId], amountOwed);
              balances[payerId][owerId] -= reduction;
              balances[owerId][payerId] -= reduction;
            }
          }
        });
      });

      // Format the response
      const formattedBalances = [];
      for (const [userId, userBalances] of Object.entries(balances)) {
        for (const [otherUserId, amount] of Object.entries(userBalances)) {
          if (amount > 0) {
            formattedBalances.push({
              from: userId,
              to: otherUserId,
              amount: parseFloat(amount.toFixed(2)),
            });
          }
        }
      }

      return res.status(200).json({ success: true, data: formattedBalances });
    } catch (error) {
      console.error('Error getting balances:', error);
      return res.status(500).json({ success: false, message: 'Error getting balances', error });
    }
  } else {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}