import mongoose from 'mongoose';
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: 'Mindful Writer' },
  location: { type: String, default: 'Pune, India' },
  avatarTheme: { type: String, default: 'lotus' }
}, { timestamps: true });
export default mongoose.model('User', userSchema);
