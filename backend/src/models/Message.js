import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, maxlength: 1000 },
}, { timestamps: true });

// Index for fast per-activity message lookups
messageSchema.index({ activityId: 1, createdAt: -1 });

export default mongoose.model('Message', messageSchema);
