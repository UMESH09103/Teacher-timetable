import mongoose from 'mongoose';

const circularSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    body: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      enum: ['General', 'Academic', 'Exam', 'Holiday', 'Urgent', 'Sports'],
      default: 'General'
    },
    targetAudience: {
      type: String,
      enum: ['all', 'teachers', 'principal'],
      default: 'all'
    },
    priority: {
      type: String,
      enum: ['normal', 'important', 'urgent'],
      default: 'normal'
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    isPinned: {
      type: Boolean,
      default: false
    },
    publishDate: {
      type: String, // YYYY-MM-DD
      required: true
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true
  }
);

circularSchema.index({ isPinned: -1, publishDate: -1, createdAt: -1 });

export const Circular = mongoose.model('Circular', circularSchema);
