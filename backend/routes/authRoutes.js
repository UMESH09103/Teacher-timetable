import express from 'express';
import {
  login,
  getMe,
  updateProfile,
  changePassword,
  resetTeacherPassword
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);
router.put('/reset-teacher-password', protect, authorize('principal'), resetTeacherPassword);

export default router;
