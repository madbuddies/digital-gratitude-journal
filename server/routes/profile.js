import express from 'express';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
const router = express.Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash');
  res.json(user);
});
router.put('/', async (req, res) => {
  const { name, role, location } = req.body;
  const user = await User.findByIdAndUpdate(req.user.id, { name, role, location }, { new: true }).select('-passwordHash');
  res.json(user);
});
export default router;
