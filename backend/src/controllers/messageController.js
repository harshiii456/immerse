import Message from '../models/Message.js';
import Participant from '../models/Participant.js';

/**
 * GET /api/messages/:activityId
 * Returns the last 50 messages for an activity.
 * Only accessible to participants (HOST or MEMBER).
 */
export const getMessages = async (req, res) => {
  try {
    const { activityId } = req.params;
    const userId = req.user._id;

    // Verify the user is a participant of this activity
    const participant = await Participant.findOne({ activityId, userId });
    if (!participant) {
      return res.status(403).json({ message: 'You are not a participant of this activity.' });
    }

    const messages = await Message.find({ activityId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'name profilePhoto')
      .lean();

    // Return in chronological order
    res.json(messages.reverse());
  } catch (error) {
    console.error('getMessages error:', error);
    res.status(500).json({ message: 'Server error fetching messages.' });
  }
};
