import { LeaveRequest } from '../models/LeaveRequest.js';
import { TeacherAbsence } from '../models/TeacherAbsence.js';
import { Timetable } from '../models/Timetable.js';
import { Substitution } from '../models/Substitution.js';
import { Teacher } from '../models/Teacher.js';
import { Notification } from '../models/Notification.js';
import { getDayOfWeek } from '../services/conflictService.js';

const getDatesInRange = (fromDate, toDate) => {
  const dates = [];
  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return dates;
  }

  const cursor = new Date(start);
  while (cursor <= end && dates.length <= 31) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
};

export const getLeaves = async (req, res, next) => {
  try {
    const { status, teacherId } = req.query;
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

    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const leaves = await LeaveRequest.find(query)
      .populate('teacherId', 'name shortName employeeId phone email designation')
      .populate('reviewedBy', 'name role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: leaves.length,
      data: leaves
    });
  } catch (error) {
    next(error);
  }
};

export const applyLeave = async (req, res, next) => {
  try {
    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    const targetTeacherId = req.user.role === 'principal' ? req.body.teacherId || ownTeacherId : ownTeacherId;

    if (!targetTeacherId) {
      return res.status(400).json({
        success: false,
        message: 'Teacher profile is required to submit a leave application'
      });
    }

    const { leaveType, fromDate, toDate, affectedPeriods, reason } = req.body;
    if (!fromDate || !toDate || !reason?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide start date, end date, and reason for leave'
      });
    }

    if (fromDate > toDate) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date'
      });
    }

    const dateRange = getDatesInRange(fromDate, toDate);
    if (dateRange.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid date range (maximum 31 days per request)'
      });
    }

    const periods =
      Array.isArray(affectedPeriods) && affectedPeriods.length > 0
        ? Array.from(new Set(affectedPeriods.map(Number).filter((p) => p >= 1 && p <= 8))).sort(
            (a, b) => a - b
          )
        : [1, 2, 3, 4, 5, 6, 7, 8];

    const leave = await LeaveRequest.create({
      teacherId: targetTeacherId,
      requestedBy: req.user._id,
      leaveType: leaveType || 'CL',
      fromDate,
      toDate,
      affectedPeriods: periods,
      reason: reason.trim(),
      status: 'pending'
    });

    const teacher = await Teacher.findById(targetTeacherId).select('name shortName');
    await Notification.create({
      recipient: null,
      teacherId: null,
      title: `नवीन रजा अर्ज (${leave.leaveType})`,
      message: `${teacher?.name || 'शिक्षक'} यांनी ${fromDate} ते ${toDate} या कालावधीसाठी रजा अर्ज सादर केला आहे. कारण: ${leave.reason}`,
      type: 'absence_logged',
      isRead: false
    });

    const populated = await LeaveRequest.findById(leave._id).populate(
      'teacherId',
      'name shortName employeeId phone email designation'
    );

    return res.status(201).json({
      success: true,
      message: 'रजा अर्ज यशस्वीरित्या सादर केला गेला (Leave request submitted successfully).',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const reviewLeave = async (req, res, next) => {
  try {
    const { status, reviewRemarks } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either approved or rejected'
      });
    }

    const leave = await LeaveRequest.findById(req.params.id).populate('teacherId', 'name shortName');
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Leave request has already been ${leave.status}`
      });
    }

    let generatedAbsencesCount = 0;
    let generatedSubstitutionsCount = 0;

    if (status === 'approved') {
      const dates = getDatesInRange(leave.fromDate, leave.toDate);
      const teacherId = leave.teacherId._id || leave.teacherId;

      for (const date of dates) {
        const day = getDayOfWeek(date);
        if (day === 'Sunday') continue;

        const sortedPeriods = [...leave.affectedPeriods].sort((a, b) => a - b);
        let absence = await TeacherAbsence.findOne({ teacherId, date });
        if (absence) {
          const combined = Array.from(new Set([...absence.affectedPeriods, ...sortedPeriods])).sort(
            (a, b) => a - b
          );
          absence.affectedPeriods = combined;
          absence.fromPeriod = Math.min(...combined);
          absence.toPeriod = Math.max(...combined);
          absence.reason = `${leave.leaveType}: ${leave.reason}`;
          await absence.save();
        } else {
          absence = await TeacherAbsence.create({
            teacherId,
            date,
            fromPeriod: Math.min(...sortedPeriods),
            toPeriod: Math.max(...sortedPeriods),
            affectedPeriods: sortedPeriods,
            reason: `${leave.leaveType}: ${leave.reason}`,
            status: 'pending',
            approvedBy: req.user._id
          });
          generatedAbsencesCount += 1;
        }

        const affectedClasses = await Timetable.find({
          teacherId,
          day,
          periodNumber: { $in: sortedPeriods }
        });

        for (const item of affectedClasses) {
          const existingSub = await Substitution.findOne({
            date,
            periodNumber: item.periodNumber,
            classId: item.classId
          });

          if (!existingSub) {
            await Substitution.create({
              date,
              periodNumber: item.periodNumber,
              classId: item.classId,
              subjectId: item.subjectId,
              roomNumber: item.roomNumber,
              originalTeacherId: teacherId,
              substituteTeacherId: null,
              absenceId: absence._id,
              status: 'pending'
            });
            generatedSubstitutionsCount += 1;
          }
        }
      }
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewRemarks = (reviewRemarks || '').trim();
    leave.reviewedAt = new Date();
    leave.generatedAbsencesCount = generatedAbsencesCount;
    leave.generatedSubstitutionsCount = generatedSubstitutionsCount;
    await leave.save();

    await Notification.create({
      recipient: leave.requestedBy,
      teacherId: leave.teacherId._id || leave.teacherId,
      title:
        status === 'approved'
          ? '✅ रजा अर्ज मंजूर (Leave Approved)'
          : '❌ रजा अर्ज नामंजूर (Leave Rejected)',
      message:
        status === 'approved'
          ? `${leave.fromDate} ते ${leave.toDate} या कालावधीचा आपला रजा अर्ज मंजूर करण्यात आला आहे.${leave.reviewRemarks ? ` शेरा: ${leave.reviewRemarks}` : ''}`
          : `${leave.fromDate} ते ${leave.toDate} या कालावधीचा आपला रजा अर्ज नामंजूर करण्यात आला आहे.${leave.reviewRemarks ? ` कारण: ${leave.reviewRemarks}` : ''}`,
      type: 'system',
      isRead: false
    });

    const populated = await LeaveRequest.findById(leave._id)
      .populate('teacherId', 'name shortName employeeId phone email designation')
      .populate('reviewedBy', 'name role');

    return res.status(200).json({
      success: true,
      message:
        status === 'approved'
          ? `Leave approved. Created ${generatedAbsencesCount} absence record(s) and ${generatedSubstitutionsCount} pending substitution ticket(s).`
          : 'Leave request rejected and teacher notified.',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const deleteLeave = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    if (
      req.user.role === 'teacher' &&
      String(leave.teacherId) !== String(ownTeacherId)
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this leave request' });
    }

    if (leave.status !== 'pending' && req.user.role !== 'principal') {
      return res.status(400).json({
        success: false,
        message: 'Only pending leave requests can be cancelled'
      });
    }

    await LeaveRequest.findByIdAndDelete(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Leave request deleted'
    });
  } catch (error) {
    next(error);
  }
};
