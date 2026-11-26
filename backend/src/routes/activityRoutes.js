import express from 'express';
import { createActivity, deleteActivity, getActivities, getActivityById, joinActivity, getMyActivities, updateActivity } from '../controllers/activityController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createActivity);
router.get('/', protect, getActivities);
router.get('/me', protect, getMyActivities);
router.put('/:id', protect, updateActivity);
router.get('/:id', protect, getActivityById);
router.delete('/:id', protect, deleteActivity);
router.post('/:id/join', protect, joinActivity);

export default router;
