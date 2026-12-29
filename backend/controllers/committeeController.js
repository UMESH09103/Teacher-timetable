import { CommitteeReport } from '../models/CommitteeReport.js';

export const getCommitteeReports = async (req, res, next) => {
  try {
    const { category, status } = req.query;
    const query = {};

    if (category && category !== 'all') query.category = category;
    if (status && status !== 'all') query.status = status;

    const reports = await CommitteeReport.find(query)
      .populate('inchargeTeacherId', 'name shortName employeeId')
      .populate('createdBy', 'name role')
      .sort({ date: -1, createdAt: -1 });

    const summary = reports.reduce(
      (acc, r) => {
        acc.totalEvents += 1;
        acc.totalParticipants += Number(r.participantsCount) || 0;
        acc.totalBudget += Number(r.budgetUsed) || 0;
        if (r.category === 'Sports') acc.sportsEvents += 1;
        return acc;
      },
      { totalEvents: 0, totalParticipants: 0, totalBudget: 0, sportsEvents: 0 }
    );

    return res.status(200).json({
      success: true,
      count: reports.length,
      summary,
      data: reports
    });
  } catch (error) {
    next(error);
  }
};

export const createCommitteeReport = async (req, res, next) => {
  try {
    const {
      committeeName,
      category,
      eventTitle,
      date,
      academicYear,
      inchargeTeacherId,
      members,
      participantsCount,
      achievements,
      summary,
      budgetUsed,
      status
    } = req.body;

    if (!committeeName?.trim() || !eventTitle?.trim() || !date || !summary?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide committee name, event title, date, and report summary'
      });
    }

    const ownTeacherId = req.user.teacherId?._id || req.user.teacherId;
    const report = await CommitteeReport.create({
      committeeName: committeeName.trim(),
      category: category || 'Sports',
      eventTitle: eventTitle.trim(),
      date,
      academicYear: (academicYear || '2026-2027').trim(),
      inchargeTeacherId: inchargeTeacherId || ownTeacherId || null,
      members: (members || '').trim(),
      participantsCount: Number(participantsCount) || 0,
      achievements: (achievements || '').trim(),
      summary: summary.trim(),
      budgetUsed: Number(budgetUsed) || 0,
      status: status || 'completed',
      createdBy: req.user._id
    });

    const populated = await CommitteeReport.findById(report._id)
      .populate('inchargeTeacherId', 'name shortName employeeId')
      .populate('createdBy', 'name role');

    return res.status(201).json({
      success: true,
      message: 'समिती अहवाल यशस्वीरित्या जतन झाला (Committee report saved).',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const updateCommitteeReport = async (req, res, next) => {
  try {
    const report = await CommitteeReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Committee report not found' });
    }

    if (req.user.role !== 'principal' && String(report.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this report' });
    }

    const fields = [
      'committeeName',
      'category',
      'eventTitle',
      'date',
      'academicYear',
      'inchargeTeacherId',
      'members',
      'participantsCount',
      'achievements',
      'summary',
      'budgetUsed',
      'status'
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        report[f] = f === 'participantsCount' || f === 'budgetUsed' ? Number(req.body[f]) || 0 : req.body[f];
      }
    }

    await report.save();
    const populated = await CommitteeReport.findById(report._id)
      .populate('inchargeTeacherId', 'name shortName employeeId')
      .populate('createdBy', 'name role');

    return res.status(200).json({
      success: true,
      message: 'Committee report updated',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCommitteeReport = async (req, res, next) => {
  try {
    const report = await CommitteeReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Committee report not found' });
    }

    if (req.user.role !== 'principal' && String(report.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this report' });
    }

    await CommitteeReport.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Committee report deleted' });
  } catch (error) {
    next(error);
  }
};
