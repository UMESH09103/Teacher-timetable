import mongoose from 'mongoose';

const committeeReportSchema = new mongoose.Schema(
  {
    committeeName: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: ['Sports', 'Cultural', 'Science', 'Discipline', 'Health', 'Library', 'Eco', 'Other'],
      default: 'Sports'
    },
    eventTitle: {
      type: String,
      required: true,
      trim: true
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true
    },
    academicYear: {
      type: String,
      default: '2026-2027',
      trim: true
    },
    inchargeTeacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null
    },
    members: {
      type: String,
      default: '',
      trim: true
    },
    participantsCount: {
      type: Number,
      default: 0,
      min: 0
    },
    achievements: {
      type: String,
      default: '',
      trim: true
    },
    summary: {
      type: String,
      required: true,
      trim: true
    },
    budgetUsed: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ['planned', 'completed', 'submitted'],
      default: 'completed'
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

committeeReportSchema.index({ date: -1, category: 1 });

export const CommitteeReport = mongoose.model('CommitteeReport', committeeReportSchema);
