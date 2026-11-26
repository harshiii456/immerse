import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String },
  institution_email: { type: String },
  bio: { type: String },
  socialHandles: { type: String },
  interests: { type: String },
  activities_joined: { type: Number, default: 0 },
  personal_email: { type: String, required: true, unique: true },
  profilePhoto: { type: String },
  collegeName: { type: String },
  circle_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Circle' },
  verificationStatus: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
