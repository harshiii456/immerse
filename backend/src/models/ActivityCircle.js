import mongoose from 'mongoose';

const activityCircleSchema = new mongoose.Schema({
  activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true },
  circleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle', required: true }
}, { timestamps: true });

export default mongoose.model('ActivityCircle', activityCircleSchema);
