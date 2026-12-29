import mongoose from 'mongoose';

const midDayMealSchema = new mongoose.Schema(
  {
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      unique: true
    },
    menu: {
      type: String,
      required: true,
      trim: true
    },
    enrolledCount: {
      type: Number,
      default: 0,
      min: 0
    },
    presentCount: {
      type: Number,
      default: 0,
      min: 0
    },
    mealsServed: {
      type: Number,
      required: true,
      min: 0
    },
    riceUsedKg: {
      type: Number,
      default: 0,
      min: 0
    },
    dalUsedKg: {
      type: Number,
      default: 0,
      min: 0
    },
    oilUsedLitre: {
      type: Number,
      default: 0,
      min: 0
    },
    openingRiceKg: {
      type: Number,
      default: 0,
      min: 0
    },
    closingRiceKg: {
      type: Number,
      default: 0,
      min: 0
    },
    remarks: {
      type: String,
      default: '',
      trim: true
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

midDayMealSchema.index({ date: -1 });

export const MidDayMeal = mongoose.model('MidDayMeal', midDayMealSchema);
