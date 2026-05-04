import express from 'express';
import Entry from '../models/Entry.js';
import { requireAuth } from '../middleware/auth.js';
const router = express.Router();
router.use(requireAuth);
router.get('/', async (req, res) => {
  const entries = await Entry.find({ user: req.user.id }).sort({ date: -1, createdAt: -1 });
  res.json(entries);
});
router.post('/', async (req, res) => {
  const { title, text, mood, date } = req.body;
  if (!title || !text || !date) return res.status(400).json({ message: 'Title, text and date are required' });
  const entry = await Entry.create({ user: req.user.id, title, text, mood, date });
  res.status(201).json(entry);
});
router.delete('/:id', async (req, res) => {
  await Entry.deleteOne({ _id: req.params.id, user: req.user.id });
  res.json({ ok: true });
});
export default router;
