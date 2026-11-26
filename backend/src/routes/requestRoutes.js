import express from 'express';
import { sendJoinRequest, updateJoinRequest, getRequestsForHost } from '../controllers/requestController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/host', protect, getRequestsForHost);
router.post('/', protect, sendJoinRequest);
router.put('/:id', protect, updateJoinRequest);

export default router;
