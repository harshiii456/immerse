import express from 'express';
import { getCircles, getUserCircle } from '../controllers/circleController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getCircles);
router.get('/my-circle', protect, getUserCircle);

export default router;
