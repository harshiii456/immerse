import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  activity_type: { type: String, enum: ['PRIVATE', 'PUBLIC'], default: 'PUBLIC' },
  join_by: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  time: { type: Date, required: true },
  location: { type: String, required: true },
  maxParticipants: { type: Number },
  tags: [{ type: String }],
  status: { type: String, enum: ['OPEN', 'FULL', 'COMPLETED', 'CANCELLED'], default: 'OPEN' },
}, { timestamps: true });

export default mongoose.model('Activity', activitySchema);
