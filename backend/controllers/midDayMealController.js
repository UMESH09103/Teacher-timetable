import { MidDayMeal } from '../models/MidDayMeal.js';

export const getMidDayMeals = async (req, res, next) => {
  try {
    const { month } = req.query; // YYYY-MM
    const query = {};
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      query.date = { $regex: `^${month}` };
    }

    const entries = await MidDayMeal.find(query)
      .populate('recordedBy', 'name role')
      .sort({ date: -1 });

    const summary = entries.reduce(
      (acc, e) => {
        acc.daysServed += 1;
        acc.totalMeals += Number(e.mealsServed) || 0;
        acc.totalRiceKg += Number(e.riceUsedKg) || 0;
        acc.totalDalKg += Number(e.dalUsedKg) || 0;
        acc.totalOilLitre += Number(e.oilUsedLitre) || 0;
        return acc;
      },
      { daysServed: 0, totalMeals: 0, totalRiceKg: 0, totalDalKg: 0, totalOilLitre: 0 }
    );

    summary.avgMealsPerDay =
      summary.daysServed > 0 ? Math.round(summary.totalMeals / summary.daysServed) : 0;
    summary.totalRiceKg = Number(summary.totalRiceKg.toFixed(2));
    summary.totalDalKg = Number(summary.totalDalKg.toFixed(2));
    summary.totalOilLitre = Number(summary.totalOilLitre.toFixed(2));
    summary.latestClosingRiceKg = entries.length > 0 ? Number(entries[0].closingRiceKg) || 0 : 0;

    return res.status(200).json({
      success: true,
      count: entries.length,
      summary,
      data: entries
    });
  } catch (error) {
    next(error);
  }
};

export const upsertMidDayMeal = async (req, res, next) => {
  try {
    const {
      date,
      menu,
      enrolledCount,
      presentCount,
      mealsServed,
      riceUsedKg,
      dalUsedKg,
      oilUsedLitre,
      openingRiceKg,
      closingRiceKg,
      remarks
    } = req.body;

    if (!date || !menu?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide date and meal menu'
      });
    }

    const opening = Number(openingRiceKg) || 0;
    const usedRice = Number(riceUsedKg) || 0;
    const computedClosing =
      closingRiceKg !== undefined && closingRiceKg !== ''
        ? Math.max(0, Number(closingRiceKg))
        : Math.max(0, Number((opening - usedRice).toFixed(2)));

    const payload = {
      date,
      menu: menu.trim(),
      enrolledCount: Number(enrolledCount) || 0,
      presentCount: Number(presentCount) || 0,
      mealsServed: Number(mealsServed) || 0,
      riceUsedKg: usedRice,
      dalUsedKg: Number(dalUsedKg) || 0,
      oilUsedLitre: Number(oilUsedLitre) || 0,
      openingRiceKg: opening,
      closingRiceKg: computedClosing,
      remarks: (remarks || '').trim(),
      recordedBy: req.user._id
    };

    const entry = await MidDayMeal.findOneAndUpdate({ date }, payload, {
      new: true,
      upsert: true,
      runValidators: true
    }).populate('recordedBy', 'name role');

    return res.status(200).json({
      success: true,
      message: 'पोषण आहार नोंद यशस्वीरित्या जतन झाली (Mid-Day Meal record saved).',
      data: entry
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMidDayMeal = async (req, res, next) => {
  try {
    const entry = await MidDayMeal.findByIdAndDelete(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Meal record not found' });
    }
    return res.status(200).json({ success: true, message: 'Meal record deleted' });
  } catch (error) {
    next(error);
  }
};
