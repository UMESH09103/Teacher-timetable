import mongoose from 'mongoose';

const periodTimingSchema = new mongoose.Schema(
  {
    period: { type: Number, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    label: { type: String, default: '' }
  },
  { _id: false }
);

const DEFAULT_WEEKDAY_TIMINGS = [
  { period: 1, startTime: '11:10', endTime: '11:50', label: 'Period 1 (11:10 - 11:50)' },
  { period: 2, startTime: '11:50', endTime: '12:25', label: 'Period 2 (11:50 - 12:25)' },
  { period: 3, startTime: '12:25', endTime: '01:00', label: 'Period 3 (12:25 - 01:00)' },
  { period: 4, startTime: '01:00', endTime: '01:35', label: 'Period 4 (01:00 - 01:35)' },
  { period: 5, startTime: '02:00', endTime: '02:35', label: 'Period 5 (02:00 - 02:35)' },
  { period: 6, startTime: '02:35', endTime: '03:10', label: 'Period 6 (02:35 - 03:10)' },
  { period: 7, startTime: '03:10', endTime: '03:45', label: 'Period 7 (03:10 - 03:45)' },
  { period: 8, startTime: '03:45', endTime: '04:20', label: 'Period 8 (03:45 - 04:20)' }
];

const DEFAULT_SATURDAY_TIMINGS = [
  { period: 1, startTime: '07:30', endTime: '08:05', label: 'Period 1 (07:30 - 08:05)' },
  { period: 2, startTime: '08:05', endTime: '08:40', label: 'Period 2 (08:05 - 08:40)' },
  { period: 3, startTime: '08:40', endTime: '09:15', label: 'Period 3 (08:40 - 09:15)' },
  { period: 4, startTime: '09:15', endTime: '09:50', label: 'Period 4 (09:15 - 09:50)' },
  { period: 5, startTime: '10:05', endTime: '10:40', label: 'Period 5 (10:05 - 10:40)' },
  { period: 6, startTime: '10:40', endTime: '11:15', label: 'Period 6 (10:40 - 11:15)' }
];

const dailyPeriodTimingsSchema = new mongoose.Schema(
  {
    Monday: { type: [periodTimingSchema], default: () => DEFAULT_WEEKDAY_TIMINGS },
    Tuesday: { type: [periodTimingSchema], default: () => DEFAULT_WEEKDAY_TIMINGS },
    Wednesday: { type: [periodTimingSchema], default: () => DEFAULT_WEEKDAY_TIMINGS },
    Thursday: { type: [periodTimingSchema], default: () => DEFAULT_WEEKDAY_TIMINGS },
    Friday: { type: [periodTimingSchema], default: () => DEFAULT_WEEKDAY_TIMINGS },
    Saturday: { type: [periodTimingSchema], default: () => DEFAULT_SATURDAY_TIMINGS }
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    schoolName: {
      type: String,
      default: 'विद्यामंदिर राजापूर'
    },
    schoolLogo: {
      type: String,
      default: '/school-logo.png'
    },
    academicYear: {
      type: String,
      default: '2026-2027'
    },
    contactEmail: {
      type: String,
      default: 'admin@school.com'
    },
    periodTimings: {
      type: [periodTimingSchema],
      default: () => DEFAULT_WEEKDAY_TIMINGS
    },
    dailyPeriodTimings: {
      type: dailyPeriodTimingsSchema,
      default: () => ({
        Monday: DEFAULT_WEEKDAY_TIMINGS,
        Tuesday: DEFAULT_WEEKDAY_TIMINGS,
        Wednesday: DEFAULT_WEEKDAY_TIMINGS,
        Thursday: DEFAULT_WEEKDAY_TIMINGS,
        Friday: DEFAULT_WEEKDAY_TIMINGS,
        Saturday: DEFAULT_SATURDAY_TIMINGS
      })
    }
  },
  {
    timestamps: true
  }
);

export const Settings = mongoose.model('Settings', settingsSchema);
