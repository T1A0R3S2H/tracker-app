import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/db/connect';
import Group from '../../../../models/Group';
import Expense from '../../../../models/Expense';
import { ITransaction } from '../../../../types';
import { Types } from 'mongoose';

interface Balance {
  userId: string;
  balance: number;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  const { groupId } = req.query;

  if (req.method === 'GET') {
    try {
      // Find the group
      const group = await Group.findById(groupId).populate('members');
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }

      // Get all expenses for the group
      const expenses = await Expense.find({ group: groupId })
        .populate('paidBy')
        .populate('splits.user');

      // Calculate net balance for each user
      const netBalances: Record<string, number> = {};

      // Initialize net balances for all members
      group.members.forEach((member: any) => {
        netBalances[member._id.toString()] = 0;
      });

      // Calculate net balances from expenses
      expenses.forEach((expense) => {
        const payerId = expense.paidBy._id.toString();
        netBalances[payerId] += expense.amount; // Payer paid the full amount

        expense.splits.forEach((split: { user: { _id: Types.ObjectId }, amountOwed: number }) => {
          const owerId = split.user._id.toString();
          const amountOwed = split.amountOwed || 0;
          netBalances[owerId] -= amountOwed; // Ower owes this amount
        });
      });

      // Create arrays of creditors (positive balance) and debtors (negative balance)
      const creditors: Balance[] = [];
      const debtors: Balance[] = [];

      for (const [userId, balance] of Object.entries(netBalances)) {
        const roundedBalance = parseFloat(balance.toFixed(2));
        if (roundedBalance > 0) {
          creditors.push({ userId, balance: roundedBalance });
        } else if (roundedBalance < 0) {
          debtors.push({ userId, balance: roundedBalance });
        }
      }

      // Sort by absolute balance (descending)
      creditors.sort((a, b) => b.balance - a.balance);
      debtors.sort((a, b) => a.balance - b.balance); // Debtors are negative, so this sorts by most debt first

      // Simplify debts using a greedy approach
      const transactions: ITransaction[] = [];

      let i = 0; // creditor index
      let j = 0; // debtor index

      while (i < creditors.length && j < debtors.length) {
        const creditor = creditors[i];
        const debtor = debtors[j];

        // Calculate the transaction amount (minimum of what's owed and what's due)
        const amount = Math.min(creditor.balance, -debtor.balance);

        if (amount > 0) {
          transactions.push({
            from: new Types.ObjectId(debtor.userId),
            to: new Types.ObjectId(creditor.userId),
            amount: parseFloat(amount.toFixed(2)),
          });

          // Update balances
          creditor.balance -= amount;
          debtor.balance += amount;

          // Move to next person if their balance is settled
          if (Math.abs(creditor.balance) < 0.01) i++;
          if (Math.abs(debtor.balance) < 0.01) j++;
        } else {
          // This should not happen, but just in case
          i++;
          j++;
        }
      }

      // Populate user details for the response
      const userMap = {};
      group.members.forEach((member: { _id: Types.ObjectId }) => {
        (userMap as Record<string, any>)[member._id.toString()] = member;
      });

      const populatedTransactions = transactions.map((transaction) => ({
        from: (userMap as Record<string, any>)[transaction.from.toString()],
        to: (userMap as Record<string, any>)[transaction.to.toString()],
        amount: transaction.amount,
      }));

      return res.status(200).json({ success: true, data: populatedTransactions });
    } catch (error) {
      console.error('Error simplifying debts:', error);
      return res.status(500).json({ success: false, message: 'Error simplifying debts', error });
    }
  } else {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}