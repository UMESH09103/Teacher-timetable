import express from 'express';
import {
  getCommitteeReports,
  createCommitteeReport,
  updateCommitteeReport,
  deleteCommitteeReport
} from '../controllers/committeeController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getCommitteeReports);
router.post('/', createCommitteeReport);
router.put('/:id', updateCommitteeReport);
router.delete('/:id', deleteCommitteeReport);

export default router;
