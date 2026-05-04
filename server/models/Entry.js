import mongoose from 'mongoose';
const entrySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  text: { type: String, required: true, trim: true },
  mood: { type: String, enum: ['😄','🙂','😐','😔','😢','😌','🌸'], default: '😄' },
  date: { type: String, required: true }
}, { timestamps: true });
export default mongoose.model('Entry', entrySchema);
