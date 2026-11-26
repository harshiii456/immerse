import Circle from '../models/Circle.js';
import UserCircle from '../models/UserCircle.js';
import User from '../models/User.js';

export const getCircles = async (req, res) => {
  try {
    const circles = await Circle.find({});
    res.json(circles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserCircle = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('circle_id');
    if (!user || !user.circle_id) {
      return res.status(404).json({ message: 'User does not belong to any circle.' });
    }
    
    const members = await UserCircle.find({ circle_id: user.circle_id._id }).populate('user_id', 'name profilePhoto bio');
    
    res.json({
      circle: user.circle_id,
      members: members.map(m => m.user_id)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
