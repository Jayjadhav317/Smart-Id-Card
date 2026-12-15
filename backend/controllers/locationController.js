import Location from '../models/Location.js';
import ApiError from '../utils/ApiError.js';
import { assertObjectId, getPagination, paginationMeta, parseOptionalDate } from '../utils/validators.js';
import { recordLocation, getLatestLocations, findLatestForDevice } from '../services/locationService.js';

// POST /api/locations/update   (hardware endpoint; authenticated by deviceAuth, not JWT)
export async function updateFromDevice(req, res) {
  const location = await recordLocation(req.device, req.body, { isSimulated: false });
  res.status(201).json({ success: true, message: 'Location recorded', data: { id: location._id } });
}

// GET /api/locations/latest
export async function latest(_req, res) {
  res.json({ success: true, data: await getLatestLocations() });
}

// GET /api/locations/:deviceId  -> latest fix of one device
export async function latestForDevice(req, res) {
  const location = await findLatestForDevice(req.params.deviceId);
  if (!location) throw ApiError.notFound(`No location recorded for ${req.params.deviceId.toUpperCase()}`);
  res.json({ success: true, data: location });
}

// GET /api/locations/history[/:deviceId]?studentId=&deviceId=&from=&to=&source=simulated|real&page=&limit=
export async function history(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 25, maxLimit: 200 });
  const filter = {};

  const deviceId = req.params.deviceId || req.query.deviceId;
  if (deviceId) filter.deviceId = String(deviceId).trim().toUpperCase();
  if (req.query.studentId) filter.studentId = assertObjectId(String(req.query.studentId), 'student id');
  if (req.query.source === 'simulated') filter.isSimulated = true;
  if (req.query.source === 'real') filter.isSimulated = false;

  const from = parseOptionalDate(req.query.from, 'from');
  const to = parseOptionalDate(req.query.to, 'to');
  if (from && to && from > to) throw ApiError.badRequest('"from" date must be before "to" date');
  if (from || to) filter.timestamp = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };

  const [records, total] = await Promise.all([
    Location.find(filter)
      .populate('studentId', 'studentId name')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit),
    Location.countDocuments(filter),
  ]);

  res.json({ success: true, data: records, pagination: paginationMeta(page, limit, total) });
}
