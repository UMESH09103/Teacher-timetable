import express from 'express';
import { getLeaves, applyLeave, reviewLeave, deleteLeave } from '../controllers/leaveController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getLeaves);
router.post('/', applyLeave);
router.put('/:id/review', authorize('principal'), reviewLeave);
router.delete('/:id', deleteLeave);

export default router;
