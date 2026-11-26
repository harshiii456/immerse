import express from 'express';
import { googleLogin, updateProfile, getProfile, getUserById } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/google', googleLogin);
router.put('/profile', protect, updateProfile);
router.get('/profile', protect, getProfile);
router.get('/user/:id', protect, getUserById);

export default router;
