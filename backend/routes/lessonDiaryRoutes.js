import express from 'express';
import {
  getLessonDiaries,
  createLessonDiary,
  updateLessonDiary,
  deleteLessonDiary
} from '../controllers/lessonDiaryController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getLessonDiaries);
router.post('/', createLessonDiary);
router.put('/:id', updateLessonDiary);
router.delete('/:id', deleteLessonDiary);

export default router;
