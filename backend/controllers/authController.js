import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Teacher } from '../models/Teacher.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_jwt_school_timetable_key_2026_x89!', {
    expiresIn: '30d'
  });
};

export const login = async (req, res, next) => {
  try {
    const { email, phone, mobile, identifier, password } = req.body;
    const input = (identifier || email || phone || mobile || '').trim();

    if (!input || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email or mobile number, and password'
      });
    }

    // Clean digits for 10-digit mobile lookup (e.g. +91 8888770916 -> 8888770916)
    const cleanDigits = input.replace(/\D/g, '').slice(-10);
    const isDigitsOnly = /^\d{10}$/.test(cleanDigits);

    const userConditions = [
      { email: input.toLowerCase() }
    ];

    if (isDigitsOnly) {
      userConditions.push({ phone: cleanDigits });
      userConditions.push({ phone: input });
      userConditions.push({ phone: new RegExp(cleanDigits + '$') });
    } else if (input.length >= 7) {
      userConditions.push({ phone: input });
    }

    let user = await User.findOne({ $or: userConditions }).populate({
      path: 'teacherId',
      populate: [
        { path: 'subjects', select: 'name code colorHex marathiName' },
        { path: 'classes', select: 'className division roomNumber displayName marathiName' }
      ]
    });

    // Fallback: If user not found directly, check if Teacher document has this phone number
    if (!user && isDigitsOnly) {
      const teacher = await Teacher.findOne({
        $or: [
          { phone: cleanDigits },
          { phone: input },
          { phone: new RegExp(cleanDigits + '$') }
        ]
      });

      if (teacher) {
        user = await User.findOne({
          $or: [
            { teacherId: teacher._id },
            { email: teacher.email }
          ]
        }).populate({
          path: 'teacherId',
          populate: [
            { path: 'subjects', select: 'name code colorHex marathiName' },
            { path: 'classes', select: 'className division roomNumber displayName marathiName' }
          ]
        });
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User account not found with this email or mobile number.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Contact administrator.'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Incorrect password.'
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || user.teacherId?.phone || '',
        role: user.role,
        avatar: user.avatar,
        teacherId: user.teacherId
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password').populate({
      path: 'teacherId',
      populate: [
        { path: 'subjects', select: 'name code colorHex' },
        { path: 'classes', select: 'className division roomNumber' }
      ]
    });

    return res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current password and new password'
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password'
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'पासवर्ड यशस्वीरित्या बदलला गेला (Password changed successfully).'
    });
  } catch (error) {
    next(error);
  }
};

export const resetTeacherPassword = async (req, res, next) => {
  try {
    const { teacherId, newPassword } = req.body;

    if (!teacherId || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please select a teacher and provide a new password'
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    const teacherUser = await User.findOne({ teacherId, role: 'teacher' });
    if (!teacherUser) {
      return res.status(404).json({
        success: false,
        message: 'Login account not found for the selected teacher'
      });
    }

    teacherUser.password = newPassword;
    await teacherUser.save();

    return res.status(200).json({
      success: true,
      message: `${teacherUser.name} यांचा पासवर्ड यशस्वीरित्या रिसेट केला (Teacher password updated).`
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name and email are required'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id }
    });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'This email is already in use by another account'
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
    }

    user.name = name.trim();
    user.email = normalizedEmail;
    if (phone !== undefined) {
      user.phone = String(phone).trim();
    }
    await user.save();

    const updated = await User.findById(user._id).select('-password').populate({
      path: 'teacherId',
      populate: [
        { path: 'subjects', select: 'name code colorHex' },
        { path: 'classes', select: 'className division roomNumber' }
      ]
    });

    return res.status(200).json({
      success: true,
      message: 'प्रोफाइल माहिती यशस्वीरित्या अद्ययावत केली (Profile updated successfully).',
      user: updated
    });
  } catch (error) {
    next(error);
  }
};
