import mongoose from 'mongoose';

const lessonDiarySchema = new mongoose.Schema(
  {
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true
    },
    periodNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 12
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    topic: {
      type: String,
      required: true,
      trim: true
    },
    subTopic: {
      type: String,
      default: '',
      trim: true
    },
    teachingMethod: {
      type: String,
      default: 'व्याख्यान व चर्चा (Lecture & Discussion)',
      trim: true
    },
    homework: {
      type: String,
      default: '',
      trim: true
    },
    completionStatus: {
      type: String,
      enum: ['planned', 'completed', 'partial'],
      default: 'completed'
    },
    remarks: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

lessonDiarySchema.index({ teacherId: 1, date: -1, periodNumber: 1 });
lessonDiarySchema.index({ classId: 1, date: -1 });

export const LessonDiary = mongoose.model('LessonDiary', lessonDiarySchema);
