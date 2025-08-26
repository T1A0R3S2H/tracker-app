import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../lib/db/connect';
import Group from '../../../models/Group';
import User from '../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  if (req.method === 'POST') {
    try {
      const { name, memberEmails } = req.body;

      if (!name || !memberEmails || !Array.isArray(memberEmails)) {
        return res.status(400).json({ success: false, message: 'Name and member emails array are required' });
      }

      // Find or create users
      const memberPromises = memberEmails.map(async (email: string) => {
        let user = await User.findOne({ email });
        if (!user) {
          // Create a new user with email as name (can be updated later)
          user = await User.create({ name: email.split('@')[0], email });
        }
        return user._id;
      });

      const memberIds = await Promise.all(memberPromises);

      // Create the group
      const group = await Group.create({
        name,
        members: memberIds,
      });

      // Populate the members for the response
      const populatedGroup = await Group.findById(group._id).populate('members');

      return res.status(201).json({ success: true, data: populatedGroup });
    } catch (error) {
      console.error('Error creating group:', error);
      return res.status(500).json({ success: false, message: 'Error creating group', error });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}