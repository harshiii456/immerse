import Activity from '../models/Activity.js';
import ActivityCircle from '../models/ActivityCircle.js';
import User from '../models/User.js';
import Participant from '../models/Participant.js';
import JoinRequest from '../models/JoinRequest.js';
import Message from '../models/Message.js';

const COMPLETABLE_STATUSES = ['OPEN', 'FULL'];

const syncCompletedActivities = async (activityIds = []) => {
  if (!activityIds.length) return;

  await Activity.updateMany(
    {
      _id: { $in: activityIds },
      time: { $lt: new Date() },
      status: { $in: COMPLETABLE_STATUSES }
    },
    {
      $set: { status: 'COMPLETED' }
    }
  );
};

const syncCompletedActivity = async (activity) => {
  if (!activity) return activity;

  const hasExpired = activity.time && new Date(activity.time) < new Date();
  if (hasExpired && COMPLETABLE_STATUSES.includes(activity.status)) {
    activity.status = 'COMPLETED';
    await activity.save();
  }

  return activity;
};

const validateActivityPayload = ({
  title,
  description,
  activity_type,
  join_by,
  time,
  location,
  maxParticipants
}) => {
  if (!String(title || '').trim() || !String(description || '').trim() || !String(location || '').trim() || !time) {
    return 'Title, description, time, and location are required.';
  }

  if (!['PUBLIC', 'PRIVATE'].includes(activity_type)) {
    return 'Invalid activity type.';
  }

  const scheduledTime = new Date(time);
  if (Number.isNaN(scheduledTime.getTime())) {
    return 'Invalid scheduled time.';
  }

  if (scheduledTime < new Date()) {
    return 'Scheduled time cannot be in the past.';
  }

  if (join_by) {
    const joinDeadline = new Date(join_by);
    if (Number.isNaN(joinDeadline.getTime())) {
      return 'Invalid join-by deadline.';
    }

    if (joinDeadline < new Date()) {
      return 'Join-by deadline cannot be in the past.';
    }

    if (joinDeadline > scheduledTime) {
      return 'Join-by deadline must be before the scheduled time.';
    }
  }

  if (!Number.isInteger(Number(maxParticipants)) || Number(maxParticipants) < 1) {
    return 'Max participants must be at least 1.';
  }

  return null;
};

export const getMyActivities = async (req, res) => {
  try {
    const participants = await Participant.find({ userId: req.user._id }).populate('activityId');
    
    // Group into created (HOST) and joined (MEMBER)
    const createdIds = participants
      .filter(p => p.role === 'HOST' && p.activityId)
      .map(p => p.activityId._id);
    const joinedIds = participants
      .filter(p => p.role === 'MEMBER' && p.activityId)
      .map(p => p.activityId._id);

    const allIds = [...createdIds, ...joinedIds];
    await syncCompletedActivities(allIds);

    const createdActivities = await Activity.find({ _id: { $in: createdIds } })
      .populate('createdBy', 'name profilePhoto').lean();
    
    const joinedActivities = await Activity.find({
      _id: { $in: joinedIds }
    })
      .populate('createdBy', 'name profilePhoto').lean();

    // 1. Fetch participant counts in a single aggregation query
    const participantCounts = await Participant.aggregate([
      { $match: { activityId: { $in: allIds }, role: { $in: ['HOST', 'MEMBER'] } } },
      { $group: { _id: '$activityId', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    for (const item of participantCounts) {
      if (item._id) countMap[item._id.toString()] = item.count;
    }

    // 2. Fetch all participant lists in a single query
    const allParticipants = await Participant.find({
      activityId: { $in: allIds }
    }).populate('userId', 'name profilePhoto').lean();

    const participantsMap = {};
    for (const p of allParticipants) {
      if (!p.activityId) continue;
      const actId = p.activityId.toString();
      if (!participantsMap[actId]) {
        participantsMap[actId] = [];
      }
      if (p.userId) {
        participantsMap[actId].push(p.userId);
      }
    }

    // 3. Fetch latest messages concurrently in parallel (Promise.all)
    const allActivities = [...createdActivities, ...joinedActivities];
    const latestMessages = await Promise.all(
      allActivities.map(activity =>
        Message.findOne({ activityId: activity._id })
          .sort({ createdAt: -1 })
          .populate('sender', 'name')
          .lean()
      )
    );

    const messageMap = {};
    allActivities.forEach((activity, index) => {
      if (latestMessages[index]) {
        messageMap[activity._id.toString()] = latestMessages[index];
      }
    });

    // 4. Map the fetched data to activities
    for (let activity of createdActivities) {
      const actId = activity._id.toString();
      activity.participantCount = countMap[actId] || 0;
      activity.latestMessage = messageMap[actId] || null;
      activity.participants = participantsMap[actId] || [];
    }
    for (let activity of joinedActivities) {
      const actId = activity._id.toString();
      activity.participantCount = countMap[actId] || 0;
      activity.latestMessage = messageMap[actId] || null;
      activity.participants = participantsMap[actId] || [];
    }

    res.json({
      created: createdActivities,
      joined: joinedActivities
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createActivity = async (req, res) => {
  const { title, description, activity_type, join_by, time, location, maxParticipants, tags } = req.body;
  
  try {
    const user = await User.findById(req.user._id);
    if (!user.circle_id) {
      return res.status(403).json({ message: 'Must be in a circle to create an activity.' });
    }

    const validationError = validateActivityPayload({
      title,
      description,
      activity_type,
      join_by,
      time,
      location,
      maxParticipants
    });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const activity = await Activity.create({
      title,
      description,
      activity_type,
      join_by,
      createdBy: user._id,
      time,
      location,
      maxParticipants,
      tags
    });

    await ActivityCircle.create({
      activityId: activity._id,
      circleId: user.circle_id
    });

    await Participant.create({
      activityId: activity._id,
      userId: user._id,
      role: 'HOST'
    });

    res.status(201).json(activity);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateActivity = async (req, res) => {
  const { title, description, activity_type, join_by, time, location, maxParticipants, tags } = req.body;

  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    await syncCompletedActivity(activity);

    const hostParticipant = await Participant.findOne({
      activityId: activity._id,
      userId: req.user._id,
      role: 'HOST'
    });

    if (!hostParticipant) {
      return res.status(403).json({ message: 'Only the host can edit this activity.' });
    }

    if (['COMPLETED', 'CANCELLED'].includes(activity.status)) {
      return res.status(400).json({ message: 'This activity can no longer be edited.' });
    }

    const participantCount = await Participant.countDocuments({
      activityId: activity._id,
      role: { $in: ['HOST', 'MEMBER'] }
    });

    if (Number(maxParticipants) < participantCount) {
      return res.status(400).json({ message: `Max participants cannot be less than the current participant count (${participantCount}).` });
    }

    const validationError = validateActivityPayload({
      title,
      description,
      activity_type,
      join_by,
      time,
      location,
      maxParticipants
    });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    activity.title = title.trim();
    activity.description = description.trim();
    activity.activity_type = activity_type;
    activity.join_by = join_by || null;
    activity.time = time;
    activity.location = location.trim();
    activity.maxParticipants = Number(maxParticipants);
    activity.tags = Array.isArray(tags) ? tags : [];
    activity.status = Number(maxParticipants) <= participantCount ? 'FULL' : 'OPEN';

    await activity.save();

    const updatedActivity = await Activity.findById(activity._id).populate('createdBy', 'name profilePhoto bio');
    res.json(updatedActivity);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    const hostParticipant = await Participant.findOne({
      activityId: activity._id,
      userId: req.user._id,
      role: 'HOST'
    });

    if (!hostParticipant) {
      return res.status(403).json({ message: 'Only the host can delete this activity.' });
    }

    await Promise.all([
      ActivityCircle.deleteMany({ activityId: activity._id }),
      Participant.deleteMany({ activityId: activity._id }),
      JoinRequest.deleteMany({ activityId: activity._id }),
      Activity.deleteOne({ _id: activity._id })
    ]);

    res.json({ message: 'Activity deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getActivities = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.circle_id) {
      return res.status(403).json({ message: 'Must be in a circle to view activities.' });
    }

    const activityCircles = await ActivityCircle.find({ circleId: user.circle_id });
    const activityIds = activityCircles.map(ac => ac.activityId);

    await syncCompletedActivities(activityIds);

    const activities = await Activity.find({
      _id: { $in: activityIds },
      status: { $ne: 'COMPLETED' }
    })
                                     .populate('createdBy', 'name profilePhoto')
                                     .lean();

    // 1. Fetch all counts in a single query
    const participantCounts = await Participant.aggregate([
      { $match: { activityId: { $in: activityIds }, role: { $in: ['HOST', 'MEMBER'] } } },
      { $group: { _id: '$activityId', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    for (const item of participantCounts) {
      if (item._id) countMap[item._id.toString()] = item.count;
    }

    // 2. Fetch user joined status for all activities in a single query
    const userJoinedList = await Participant.find({
      activityId: { $in: activityIds },
      userId: req.user._id
    }).select('activityId').lean();
    const userJoinedSet = new Set(userJoinedList.map(p => p.activityId.toString()));

    // 3. Map fetched details back to activities
    for (let activity of activities) {
      const actId = activity._id.toString();
      activity.participantCount = countMap[actId] || 0;
      activity.userJoined = userJoinedSet.has(actId);
    }

    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getActivityById = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id).populate('createdBy', 'name bio profilePhoto');
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    await syncCompletedActivity(activity);

    const hostParticipant = await Participant.findOne({
      activityId: activity._id,
      userId: req.user._id,
      role: 'HOST'
    });

    if (activity.status === 'COMPLETED' && !hostParticipant) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    const participants = await Participant.find({ activityId: activity._id }).populate('userId', 'name profilePhoto');
    
    let userRequestStatus = null;
    const request = await JoinRequest.findOne({ activityId: activity._id, userId: req.user._id });
    if (request) {
      userRequestStatus = request.status;
    }

    res.json({
      activity,
      participants,
      userRequestStatus
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const joinActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    await syncCompletedActivity(activity);

    if (activity.status === 'COMPLETED' || (activity.time && new Date(activity.time) < new Date())) {
      return res.status(400).json({ message: 'This activity has already been completed.' });
    }

    if (activity.status === 'CANCELLED') {
      return res.status(400).json({ message: 'This activity has been cancelled.' });
    }

    if (activity.activity_type !== 'PUBLIC') {
      return res.status(400).json({ message: 'Can only join PUBLIC activities directly. Send a join request for PRIVATE ones.' });
    }

    const existingParticipant = await Participant.findOne({ activityId: activity._id, userId: req.user._id });
    if (existingParticipant) {
      return res.status(400).json({ message: 'Already joined this activity.' });
    }

    const participantsCount = await Participant.countDocuments({ activityId: activity._id });
    if (activity.maxParticipants && participantsCount >= activity.maxParticipants) {
        return res.status(400).json({ message: "Activity is already full." });
    }

    const participant = await Participant.create({
      activityId: activity._id,
      userId: req.user._id,
      role: 'MEMBER'
    });

    res.status(201).json(participant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
