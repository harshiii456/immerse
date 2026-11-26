import JoinRequest from '../models/JoinRequest.js';
import Activity from '../models/Activity.js';
import Participant from '../models/Participant.js';

const COMPLETABLE_STATUSES = ['OPEN', 'FULL'];

const syncCompletedActivity = async (activity) => {
  if (!activity) return activity;

  const hasExpired = activity.time && new Date(activity.time) < new Date();
  if (hasExpired && COMPLETABLE_STATUSES.includes(activity.status)) {
    activity.status = 'COMPLETED';
    await activity.save();
  }

  return activity;
};

export const sendJoinRequest = async (req, res) => {
  const { activityId } = req.body;
  try {
    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ message: 'Activity not found' });

    await syncCompletedActivity(activity);

    if (activity.status === 'COMPLETED' || (activity.time && new Date(activity.time) < new Date())) {
      return res.status(400).json({ message: 'This activity has already been completed.' });
    }

    if (activity.status === 'CANCELLED') {
      return res.status(400).json({ message: 'This activity has been cancelled.' });
    }
    
    if (activity.activity_type !== 'PRIVATE') {
      return res.status(400).json({ message: 'Can only request to join PRIVATE activities. You might just join public ones directly.' });
    }

    const existingRequest = await JoinRequest.findOne({ activityId, userId: req.user._id });
    if (existingRequest) {
      return res.status(400).json({ message: 'Join request already sent.' });
    }

    const joinRequest = await JoinRequest.create({
      activityId,
      userId: req.user._id
    });
    
    res.status(201).json(joinRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateJoinRequest = async (req, res) => {
  const { status } = req.body;
  try {
    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) return res.status(404).json({ message: 'Request not found' });

    const activity = await Activity.findById(joinRequest.activityId);
    if (!activity) return res.status(404).json({ message: 'Activity not found' });

    await syncCompletedActivity(activity);

    const participantInfo = await Participant.findOne({ activityId: joinRequest.activityId, userId: req.user._id, role: 'HOST' });
    if (!participantInfo) {
      return res.status(403).json({ message: 'Only host can approve/reject requests.' });
    }

    if (activity.status === 'COMPLETED') {
      return res.status(400).json({ message: 'Completed activities can no longer accept join requests.' });
    }

    joinRequest.status = status;
    await joinRequest.save();

    if (status === 'APPROVED') {
      await Participant.create({
        activityId: joinRequest.activityId,
        userId: joinRequest.userId,
        role: 'MEMBER'
      });
    }

    res.json(joinRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRequestsForHost = async (req, res) => {
  try {
    // Find all activities where this user is HOST
    const hostedActivities = await Participant.find({ userId: req.user._id, role: 'HOST' })
                                              .select('activityId');
    const activityIds = hostedActivities.map(p => p.activityId);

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

    const activeHostedActivities = await Activity.find({
      _id: { $in: activityIds },
      status: { $ne: 'COMPLETED' }
    }).select('_id');
    const activeActivityIds = activeHostedActivities.map(activity => activity._id);

    // Find all PENDING join requests for those activities
    const requests = await JoinRequest.find({ activityId: { $in: activeActivityIds }, status: 'PENDING' })
                                      .populate('userId', 'name profilePhoto bio')
                                      .populate('activityId', 'title');

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
