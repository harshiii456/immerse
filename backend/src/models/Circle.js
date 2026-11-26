import mongoose from 'mongoose';

const circleSchema = new mongoose.Schema({
  institution_name: { type: String, required: true },
  members_count: { type: Number, default: 0 },
  mail_extension: { type: String, required: true, unique: true },
  location: { type: String }
}, { timestamps: true });

export default mongoose.model('Circle', circleSchema);
