import { Circular } from '../models/Circular.js';
import { User } from '../models/User.js';

export const getCirculars = async (req, res, next) => {
  try {
    const { category } = req.query;
    const query = {};

    if (req.user.role === 'teacher') {
      query.targetAudience = { $in: ['all', 'teachers'] };
    }
    if (category && category !== 'all') {
      query.category = category;
    }

    const [circulars, totalActiveTeachers] = await Promise.all([
      Circular.find(query)
        .populate('issuedBy', 'name role')
        .sort({ isPinned: -1, publishDate: -1, createdAt: -1 }),
      User.countDocuments({ role: 'teacher', isActive: true })
    ]);

    const userIdStr = String(req.user._id);
    const enriched = circulars.map((doc) => {
      const obj = doc.toObject();
      obj.readCount = obj.readBy?.length || 0;
      obj.totalTargetTeachers = totalActiveTeachers;
      obj.isReadByMe = (obj.readBy || []).some((id) => String(id) === userIdStr);
      return obj;
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched
    });
  } catch (error) {
    next(error);
  }
};

export const createCircular = async (req, res, next) => {
  try {
    const { title, body, category, targetAudience, priority, isPinned, publishDate } = req.body;
    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both circular title and message body'
      });
    }

    const circular = await Circular.create({
      title: title.trim(),
      body: body.trim(),
      category: category || 'General',
      targetAudience: targetAudience || 'all',
      priority: priority || 'normal',
      isPinned: Boolean(isPinned),
      publishDate: publishDate || new Date().toISOString().slice(0, 10),
      issuedBy: req.user._id,
      readBy: [req.user._id]
    });

    const populated = await Circular.findById(circular._id).populate('issuedBy', 'name role');
    return res.status(201).json({
      success: true,
      message: 'सूचना / परिपत्रक यशस्वीरित्या प्रसिद्ध केले (Circular published).',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

export const togglePinCircular = async (req, res, next) => {
  try {
    const circular = await Circular.findById(req.params.id);
    if (!circular) {
      return res.status(404).json({ success: false, message: 'Circular not found' });
    }

    circular.isPinned = !circular.isPinned;
    await circular.save();

    return res.status(200).json({
      success: true,
      message: circular.isPinned ? 'Circular pinned to top' : 'Circular unpinned',
      data: circular
    });
  } catch (error) {
    next(error);
  }
};

export const markCircularRead = async (req, res, next) => {
  try {
    const circular = await Circular.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );

    if (!circular) {
      return res.status(404).json({ success: false, message: 'Circular not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Marked as read',
      data: { _id: circular._id, readCount: circular.readBy.length }
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCircular = async (req, res, next) => {
  try {
    const circular = await Circular.findByIdAndDelete(req.params.id);
    if (!circular) {
      return res.status(404).json({ success: false, message: 'Circular not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Circular deleted'
    });
  } catch (error) {
    next(error);
  }
};
