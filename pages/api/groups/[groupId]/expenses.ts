import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/db/connect';
import Group from '../../../../models/Group';
import Expense from '../../../../models/Expense';
import { ISplit } from '../../../../types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  const { groupId } = req.query;

  if (req.method === 'POST') {
    try {
      const { description, amount, paidBy, splitType, splits } = req.body;

      if (!description || !amount || !paidBy || !splitType || !splits) {
        return res.status(400).json({
          success: false,
          message: 'Description, amount, paidBy, splitType, and splits are required',
        });
      }

      // Find the group
      // After finding the group and before creating the expense
      const group = await Group.findById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }
      
      // Add currency validation
      const currency = req.body.currency || 'USD';
      if (group.currency && currency !== group.currency) {
        return res.status(400).json({
          success: false,
          message: `Currency mismatch: Expense currency (${currency}) does not match group currency (${group.currency})`,
        });
      }

      // Ensure paidBy user is a member of the group
      if (!group.members.some((member: any) => member.toString() === paidBy)) {
        return res.status(400).json({ success: false, message: 'Payer must be a member of the group' });
      }

      // Validate all users in splits are members of the group
      for (const split of splits) {
        if (!group.members.some((member: any) => member.toString() === split.user)) {
          return res.status(400).json({
            success: false,
            message: `User ${split.user} in splits is not a member of the group`,
          });
        }
      }

      // Validate splits based on splitType
      if (splitType === 'equal') {
        // For equal splits, we'll calculate the amount per person
        const amountPerPerson = amount / splits.length;
        splits.forEach((split: ISplit) => {
          split.amountOwed = amountPerPerson;
        });
      } else if (splitType === 'exact') {
        // For exact splits, ensure the sum equals the total amount
        const totalSplit = splits.reduce((sum: number, split: ISplit) => sum + (split.amountOwed || 0), 0);
        if (Math.abs(totalSplit - amount) > 0.01) { // Allow for small floating point errors
          return res.status(400).json({
            success: false,
            message: `Sum of exact splits (${totalSplit}) does not equal total amount (${amount})`,
          });
        }
      } else if (splitType === 'percentage') {
        // For percentage splits, ensure percentages sum to 100
        const totalPercentage = splits.reduce((sum: number, split: ISplit) => sum + (split.percentage || 0), 0);
        if (Math.abs(totalPercentage - 100) > 0.01) { // Allow for small floating point errors
          return res.status(400).json({
            success: false,
            message: `Sum of percentages (${totalPercentage}) does not equal 100%`,
          });
        }

        // Calculate actual amounts based on percentages
        splits.forEach((split: ISplit) => {
          split.amountOwed = amount * (split.percentage || 0) / 100;
        });
      }

      // Create the expense
      // When creating the expense, include the currency
      const expense = await Expense.create({
        description,
        amount,
        currency, // Add currency field
        group: groupId,
        paidBy,
        splitType,
        splits,
      });

      // Populate the expense for the response
      const populatedExpense = await Expense.findById(expense._id)
        .populate('paidBy')
        .populate('group')
        .populate('splits.user');

      return res.status(201).json({ success: true, data: populatedExpense });
    } catch (error) {
      console.error('Error creating expense:', error);
      return res.status(500).json({ success: false, message: 'Error creating expense', error });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}