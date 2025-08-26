import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '../../../../lib/db/connect';
import Group from '../../../../models/Group';
import User from '../../../../models/User';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await dbConnect();

  const { groupId } = req.query;

  if (req.method === 'POST') {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ success: false, message: 'Email is required' });
      }

      // Find the group
      const group = await Group.findById(groupId);
      if (!group) {
        return res.status(404).json({ success: false, message: 'Group not found' });
      }

      // Find or create the user
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ name: email.split('@')[0], email });
      }

      // Check if user is already a member
      if (group.members.includes(user._id)) {
        return res.status(400).json({ success: false, message: 'User is already a member of this group' });
      }

      // Add user to group
      group.members.push(user._id);
      await group.save();

      // Populate the members for the response
      const populatedGroup = await Group.findById(group._id).populate('members');

      return res.status(200).json({ success: true, data: populatedGroup });
    } catch (error) {
      console.error('Error adding member to group:', error);
      return res.status(500).json({ success: false, message: 'Error adding member to group', error });
    }
  } else {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ success: false, message: `Method ${req.method} Not Allowed` });
  }
}