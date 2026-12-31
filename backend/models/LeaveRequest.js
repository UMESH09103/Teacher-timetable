import mongoose from 'mongoose';

const leaveRequestSchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    leaveType: {
      type: String,
      enum: ['CL', 'ML', 'SL', 'EL', 'DL', 'HD', 'Other'],
      default: 'CL'
    },
    fromDate: {
      type: String, // YYYY-MM-DD
      required: true
    },
    toDate: {
      type: String, // YYYY-MM-DD
      required: true
    },
    affectedPeriods: {
      type: [Number],
      default: [1, 2, 3, 4, 5, 6, 7, 8]
    },
    reason: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewRemarks: {
      type: String,
      default: '',
      trim: true
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    generatedAbsencesCount: {
      type: Number,
      default: 0
    },
    generatedSubstitutionsCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

leaveRequestSchema.index({ teacherId: 1, status: 1, fromDate: -1 });
leaveRequestSchema.index({ status: 1, createdAt: -1 });

export const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
