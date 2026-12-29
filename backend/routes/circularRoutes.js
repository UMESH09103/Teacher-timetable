import express from 'express';
import {
  getCirculars,
  createCircular,
  togglePinCircular,
  markCircularRead,
  deleteCircular
} from '../controllers/circularController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getCirculars);
router.post('/', authorize('principal'), createCircular);
router.put('/:id/pin', authorize('principal'), togglePinCircular);
router.put('/:id/read', markCircularRead);
router.delete('/:id', authorize('principal'), deleteCircular);

export default router;
