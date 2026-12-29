import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRoutes from './routes/authRoutes.js';
import teacherRoutes from './routes/teacherRoutes.js';
import classRoutes from './routes/classRoutes.js';
import subjectRoutes from './routes/subjectRoutes.js';
import timetableRoutes from './routes/timetableRoutes.js';
import absenceRoutes from './routes/absenceRoutes.js';
import substitutionRoutes from './routes/substitutionRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import categoryStrengthRoutes from './routes/categoryStrengthRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import lessonDiaryRoutes from './routes/lessonDiaryRoutes.js';
import circularRoutes from './routes/circularRoutes.js';
import midDayMealRoutes from './routes/midDayMealRoutes.js';
import committeeRoutes from './routes/committeeRoutes.js';

dotenv.config();

// Connect eagerly in standalone server mode; serverless requests await connectDB() per invocation
if (!process.env.VERCEL) {
  connectDB().catch(() => {
    process.exit(1);
  });
}

const app = express();

// Middlewares
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin, localhost, or deployed browser origins (including Vercel previews)
    if (!origin || /^http:\/\/localhost(:\d+)?$/.test(origin) || /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(express.json());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoints
app.get('/api', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'EduTime API is running',
    health: '/api/health'
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', time: new Date().toISOString() });
});

// Ensure MongoDB connection is ready before any API route runs (essential for Vercel cold starts)
app.use('/api', async (req, res, next) => {
  if (req.path === '/' || req.path === '/health') {
    return next();
  }
  try {
    await connectDB();
    return next();
  } catch (error) {
    return next(error);
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/absences', absenceRoutes);
app.use('/api/substitutions', substitutionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/category-strength', categoryStrengthRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/lesson-diary', lessonDiaryRoutes);
app.use('/api/circulars', circularRoutes);
app.use('/api/mid-day-meal', midDayMealRoutes);
app.use('/api/committees', committeeRoutes);

// Catch unknown /api routes with JSON 404
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
});

// Serve Frontend build in standalone production (Render / local); Vercel CDN serves static assets directly
if (!process.env.VERCEL) {
  const frontendDist = path.resolve(__dirname, '../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }
}

// Root fallback when backend is deployed standalone (e.g. separate Vercel backend project)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'EduTime API is running',
    health: '/api/health'
  });
});

// Error Handler Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[Server] School Smart Timetable Server running on port ${PORT}`);
  });
}

export default app;
