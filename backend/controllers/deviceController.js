import Device, { DEVICE_STATUSES } from '../models/Device.js';
import Student from '../models/Student.js';
import ApiError from '../utils/ApiError.js';
import settings from '../config/settings.js';
import { assertObjectId, escapeRegex, getPagination, isObjectId, paginationMeta } from '../utils/validators.js';
import { generateDeviceKey, hashDeviceKey } from '../utils/deviceKey.js';
import { assignDevice, findDeviceByAnyId, unassignDevice } from '../services/assignmentService.js';
import { stopIfRunning } from '../services/simulationService.js';
import { findLatestForDevice } from '../services/locationService.js';

const STUDENT_FIELDS = 'studentId name photo collegeName department rollNumber';

async function loadDevice(id) {
  const device = await findDeviceByAnyId(id);
  if (!device) throw ApiError.notFound('Device not found');
  return device;
}

const populated = (id) => Device.findById(id).populate('studentId', STUDENT_FIELDS);

// GET /api/devices?search=&status=&connectivity=online|offline&assigned=true|false&page=&limit=
export async function getDevices(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 50, maxLimit: 200 });
  const filter = {};
  if (req.query.search) filter.deviceId = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
  if (req.query.status) {
    if (!DEVICE_STATUSES.includes(req.query.status)) throw ApiError.badRequest('Invalid status filter');
    filter.status = req.query.status;
  }
  const onlineSince = new Date(Date.now() - settings.deviceOfflineAfterMs);
  if (req.query.connectivity === 'online') filter.lastSeen = { $gte: onlineSince };
  if (req.query.connectivity === 'offline') filter.$or = [{ lastSeen: null }, { lastSeen: { $lt: onlineSince } }];
  if (req.query.assigned === 'true') filter.studentId = { $type: 'objectId' };
  if (req.query.assigned === 'false') filter.studentId = null;

  const [devices, total] = await Promise.all([
    Device.find(filter).populate('studentId', STUDENT_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Device.countDocuments(filter),
  ]);
  res.json({ success: true, data: devices, pagination: paginationMeta(page, limit, total) });
}

// GET /api/devices/:id   (:id = Mongo _id or deviceId such as GPS001)
export async function getDevice(req, res) {
  const device = await loadDevice(req.params.id);
  const [full, latestLocation] = await Promise.all([populated(device._id), findLatestForDevice(device.deviceId)]);
  res.json({ success: true, data: { ...full.toJSON(), latestLocation } });
}

// POST /api/devices
export async function createDevice(req, res) {
  const { deviceId, status, notes, studentId } = req.body || {};
  const apiKey = generateDeviceKey();

  let student = null;
  if (studentId) {
    assertObjectId(String(studentId), 'student id');
    student = await Student.findById(studentId);
    if (!student) throw ApiError.badRequest('Student not found');
    if (student.assignedDevice) throw ApiError.conflict(`Student ${student.studentId} already has a device. Unassign it first.`);
  }

  const device = await Device.create({ deviceId, status, notes, apiKeyHash: hashDeviceKey(apiKey) });
  if (student) await assignDevice(device, student);

  res.status(201).json({
    success: true,
    message: 'Device registered. Store the device API key now – it will not be shown again.',
    data: (await populated(device._id)).toJSON(),
    apiKey,
  });
}

// PUT /api/devices/:id   (status / notes only; the hardware ID itself is immutable)
export async function updateDevice(req, res) {
  const device = await loadDevice(req.params.id);
  const body = req.body || {};
  if (body.deviceId !== undefined && String(body.deviceId).trim().toUpperCase() !== device.deviceId) {
    throw ApiError.badRequest('Device ID cannot be changed. Register a new device instead.');
  }
  if (body.status !== undefined) device.status = body.status;
  if (body.notes !== undefined) device.notes = body.notes;
  await device.save();

  if (device.status !== 'active') await stopIfRunning(device.deviceId);
  res.json({ success: true, message: 'Device updated', data: (await populated(device._id)).toJSON() });
}

// PUT /api/devices/:id/assign   body: { studentId: "<student _id>" | null }
export async function assignDeviceToStudent(req, res) {
  const device = await loadDevice(req.params.id);
  const { studentId } = req.body || {};

  if (studentId === null || studentId === '' || studentId === undefined) {
    await unassignDevice(device);
    return res.json({ success: true, message: 'Device unassigned', data: (await populated(device._id)).toJSON() });
  }

  if (!isObjectId(String(studentId))) throw ApiError.badRequest('Invalid student id');
  const student = await Student.findById(studentId);
  if (!student) throw ApiError.notFound('Student not found');

  await assignDevice(device, student);
  res.json({
    success: true,
    message: `Device ${device.deviceId} assigned to ${student.name}`,
    data: (await populated(device._id)).toJSON(),
  });
}

// POST /api/devices/:id/regenerate-key
export async function regenerateKey(req, res) {
  const device = await loadDevice(req.params.id);
  const apiKey = generateDeviceKey();
  await Device.updateOne({ _id: device._id }, { $set: { apiKeyHash: hashDeviceKey(apiKey) } });
  res.json({ success: true, message: 'New device API key generated. The old key no longer works.', apiKey });
}

// DELETE /api/devices/:id
export async function deleteDevice(req, res) {
  const device = await loadDevice(req.params.id);
  await stopIfRunning(device.deviceId);
  await Student.updateMany({ assignedDevice: device._id }, { $set: { assignedDevice: null } });
  await device.deleteOne();
  // Location history is intentionally kept for audit purposes.
  res.json({ success: true, message: 'Device deleted' });
}
