import { LessonDiary } from '../models/LessonDiary.js';

export const getLessonDiaries = async (req, res, next) => {
  try {
    const { date, fromDate, toDate, teacherId, classId, subjectId } = req.query;
    const query = {};

    if (req.user.role === 'teacher') {
      const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
      if (!ownTeacherId) {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
      query.teacherId = ownTeacherId;
    } else if (teacherId) {
      query.teacherId = teacherId;
    }

    if (classId) query.classId = classId;
    if (subjectId) query.subjectId = subjectId;

    if (date) {
      query.date = date;
    } else if (fromDate || toDate) {
      query.date = {};
      if (fromDate) query.date.$gte = fromDate;
      if (toDate) query.date.$lte = toDate;
    }

    const entries = await LessonDiary.find(query)
      .populate('teacherId', 'name shortName employeeId')
      .populate('classId', 'className division displayName roomNumber')
      .populate('subjectId', 'name marathiName code colorHex')
      .sort({ date: -1, periodNumber: 1 });

    return res.status(200).json({
      success: true,
      count: entries.length,
      data: entries
    });
  } catch (error) {
    next(error);
  }
};

export const createLessonDiary = async (req, res, next) => {
  try {
    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    const targetTeacherId = req.user.role === 'principal' ? req.body.teacherId || ownTeacherId : ownTeacherId;

    if (!targetTeacherId) {
      return res.status(400).json({
        success: false,
        message: 'Teacher profile is required to add a lesson diary entry'
      });
    }

    const { date, periodNumber, classId, subjectId, topic, subTopic, teachingMethod, homework, completionStatus, remarks } = req.body;

    if (!date || !periodNumber || !classId || !subjectId || !topic?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide date, period, class, subject, and lesson topic'
      });
    }

    const entry = await LessonDiary.create({
      teacherId: targetTeacherId,
      date,
      periodNumber: Number(periodNumber),
      classId,
      subjectId,
      topic: topic.trim(),
      subTopic: (subTopic || '').trim(),
      teachingMethod: (teachingMethod || 'व्याख्यान व चर्चा (Lecture & Discussion)').trim(),
      homework: (homework || '').trim(),
      completionStatus: completionStatus || 'completed',
      remarks: (remarks || '').trim()
    });

    const populated = await LessonDiary.findById(entry._id)
      .populate('teacherId', 'name shortName employeeId')
      .populate('classId', 'className division displayName roomNumber')
      .populate('subjectId', 'name marathiName code colorHex');

    return res.status(201).json({
      success: true,
      message: 'टाचण वही नोंद यशस्वीरित्या जतन केली (Lesson diary entry saved).',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const updateLessonDiary = async (req, res, next) => {
  try {
    const entry = await LessonDiary.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Lesson diary entry not found' });
    }

    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    if (req.user.role === 'teacher' && String(entry.teacherId) !== String(ownTeacherId)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this entry' });
    }

    const allowedFields = [
      'date',
      'periodNumber',
      'classId',
      'subjectId',
      'topic',
      'subTopic',
      'teachingMethod',
      'homework',
      'completionStatus',
      'remarks'
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        entry[field] = field === 'periodNumber' ? Number(req.body[field]) : req.body[field];
      }
    }

    await entry.save();

    const populated = await LessonDiary.findById(entry._id)
      .populate('teacherId', 'name shortName employeeId')
      .populate('classId', 'className division displayName roomNumber')
      .populate('subjectId', 'name marathiName code colorHex');

    return res.status(200).json({
      success: true,
      message: 'टाचण वही नोंद अद्ययावत केली (Lesson diary entry updated).',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const deleteLessonDiary = async (req, res, next) => {
  try {
    const entry = await LessonDiary.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Lesson diary entry not found' });
    }

    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    if (req.user.role === 'teacher' && String(entry.teacherId) !== String(ownTeacherId)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this entry' });
    }

    await LessonDiary.findByIdAndDelete(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Lesson diary entry deleted'
    });
  } catch (error) {
    next(error);
  }
};
