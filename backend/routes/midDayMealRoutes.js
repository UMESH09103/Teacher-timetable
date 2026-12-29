import express from 'express';
import { getMidDayMeals, upsertMidDayMeal, deleteMidDayMeal } from '../controllers/midDayMealController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', getMidDayMeals);
router.post('/', authorize('principal'), upsertMidDayMeal);
router.delete('/:id', authorize('principal'), deleteMidDayMeal);

export default router;
