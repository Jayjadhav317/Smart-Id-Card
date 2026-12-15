import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import ApiError from '../utils/ApiError.js';
import settings from '../config/settings.js';

const signToken = (admin) =>
  jwt.sign({ id: admin._id.toString() }, process.env.JWT_SECRET, { expiresIn: settings.jwtExpiresIn });

// POST /api/auth/login
export async function login(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw ApiError.badRequest('Email and password are required');

  const admin = await Admin.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password.
  if (!admin || !(await admin.matchPassword(password))) throw ApiError.unauthorized('Invalid email or password');

  res.json({ success: true, data: { token: signToken(admin), admin: admin.toJSON() } });
}

// GET /api/auth/me
export function getMe(req, res) {
  res.json({ success: true, data: req.admin });
}

// PUT /api/auth/password
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || !currentPassword || !newPassword) {
    throw ApiError.badRequest('Current password and new password are required');
  }
  if (newPassword.length < 8) throw ApiError.badRequest('New password must be at least 8 characters');

  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!(await admin.matchPassword(currentPassword))) throw ApiError.badRequest('Current password is incorrect');

  admin.password = newPassword;
  await admin.save();
  res.json({ success: true, message: 'Password updated' });
}
