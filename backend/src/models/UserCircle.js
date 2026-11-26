import mongoose from 'mongoose';

const userCircleSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  circle_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle', required: true }
}, { timestamps: true });

export default mongoose.model('UserCircle', userCircleSchema);
