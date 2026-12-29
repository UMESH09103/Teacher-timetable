import { Settings } from '../models/Settings.js';

// @desc    Get school settings
// @route   GET /api/settings
// @access  Private (Principal & Teacher)
export const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

// @desc    Update school settings
// @route   PUT /api/settings
// @access  Private (Principal only)
export const updateSettings = async (req, res, next) => {
  try {
    const payload = { ...req.body };

    // Keep default periodTimings aligned with Monday when daily schedules are saved
    if (Array.isArray(payload.dailyPeriodTimings?.Monday) && payload.dailyPeriodTimings.Monday.length > 0) {
      payload.periodTimings = payload.dailyPeriodTimings.Monday;
    }

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(payload);
    } else {
      settings = await Settings.findByIdAndUpdate(settings._id, payload, {
        new: true,
        runValidators: true
      });
    }
    res.json({ success: true, data: settings, message: 'Settings updated successfully' });
  } catch (error) {
    next(error);
  }
};
