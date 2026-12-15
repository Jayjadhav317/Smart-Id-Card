import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Device from '../models/Device.js';
import ApiError from '../utils/ApiError.js';
import { deviceKeyMatches } from '../utils/deviceKey.js';

/** Admin authentication: requires `Authorization: Bearer <JWT>`. */
export async function protect(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('Not authorized, token missing');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw ApiError.unauthorized('Not authorized, token invalid or expired');
  }

  const admin = await Admin.findById(payload.id);
  if (!admin) throw ApiError.unauthorized('Not authorized, admin no longer exists');

  req.admin = admin;
  next();
}

/**
 * Hardware authentication, deliberately separate from admin JWTs.
 * The device sends its own API key in the `x-device-key` header and its
 * deviceId in the JSON body; both must match a registered, active device.
 */
export async function deviceAuth(req, _res, next) {
  const key = req.headers['x-device-key'];
  const deviceId = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim().toUpperCase() : '';

  if (!key || !deviceId) throw ApiError.unauthorized('Device authentication required');

  const device = await Device.findOne({ deviceId }).select('+apiKeyHash');
  // Same message for unknown device and bad key, so IDs can't be probed.
  if (!device || !deviceKeyMatches(key, device.apiKeyHash)) {
    throw ApiError.unauthorized('Invalid device credentials');
  }
  if (device.status !== 'active') throw ApiError.forbidden(`Device ${device.deviceId} is ${device.status}`);

  req.device = device;
  next();
}
