import { Router } from 'express';
import mongoose from 'mongoose';
import Task from './models/Task.js';
import { requireAuth } from './auth.js';

const router = Router();
router.use(requireAuth);
const statuses = ['todo', 'in-progress', 'done'];
const priorities = ['low', 'medium', 'high'];
const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function parseDueDate(value) {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return undefined;
  return new Date(value);
}

router.get('/', async (req, res, next) => {
  try {
    const filter = { owner: req.user._id };
    if (req.query.status) {
      if (!statuses.includes(req.query.status)) return res.status(400).json({ error: 'Invalid status filter' });
      filter.status = req.query.status;
    }
    if (req.query.priority) {
      if (!priorities.includes(req.query.priority)) return res.status(400).json({ error: 'Invalid priority filter' });
      filter.priority = req.query.priority;
    }
    if (req.query.q) {
      const term = escapeRegex(String(req.query.q).slice(0, 100));
      filter.$or = [{ title: { $regex: term, $options: 'i' } }, { description: { $regex: term, $options: 'i' } }];
    }
    if (req.query.overdue === 'true') {
      filter.dueDate = { $lt: new Date(), $ne: null };
      filter.status = { $ne: 'done' };
    }
    const tasks = await Task.find(filter).sort({ dueDate: 1, createdAt: -1 });
    res.json({ tasks });
  } catch (error) { next(error); }
});

router.get('/summary', async (req, res, next) => {
  try {
    const [groups, overdue] = await Promise.all([
      Task.aggregate([{ $match: { owner: new mongoose.Types.ObjectId(req.user.id) } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Task.find({ owner: req.user._id, dueDate: { $lt: new Date(), $ne: null }, status: { $ne: 'done' } }).sort({ dueDate: 1 })
    ]);
    const counts = { todo: 0, 'in-progress': 0, done: 0 };
    for (const group of groups) counts[group._id] = group.count;
    res.json({ counts, overdue });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { title, description = '', status = 'todo', priority = 'medium' } = req.body;
    const dueDate = req.body.dueDate === undefined ? null : parseDueDate(req.body.dueDate);
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 160) return res.status(400).json({ error: 'Title is required (maximum 160 characters)' });
    if (dueDate === undefined) return res.status(400).json({ error: 'Invalid due date' });
    const task = await Task.create({ title: title.trim(), description, status, priority, dueDate, owner: req.user._id });
    res.status(201).json({ task });
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message });
    next(error);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid task id' });
    const updates = {};
    for (const key of ['title', 'description', 'status', 'priority', 'dueDate']) {
      if (Object.hasOwn(req.body, key)) updates[key] = req.body[key];
    }
    if (Object.hasOwn(updates, 'title')) {
      if (typeof updates.title !== 'string' || !updates.title.trim() || updates.title.trim().length > 160) return res.status(400).json({ error: 'Title is required (maximum 160 characters)' });
      updates.title = updates.title.trim();
    }
    if (Object.hasOwn(updates, 'dueDate')) {
      updates.dueDate = parseDueDate(updates.dueDate);
      if (updates.dueDate === undefined) return res.status(400).json({ error: 'Invalid due date' });
    }
    const task = await Task.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, updates, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ task });
  } catch (error) {
    if (error.name === 'ValidationError') return res.status(400).json({ error: error.message });
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid task id' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
