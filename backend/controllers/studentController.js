import Student from '../models/Student.js';
import Device from '../models/Device.js';
import ApiError from '../utils/ApiError.js';
import { assertObjectId, escapeRegex, getPagination, isObjectId, paginationMeta, pick } from '../utils/validators.js';
import { assertAssignable, assignDevice, unassignDevice } from '../services/assignmentService.js';

const EDITABLE_FIELDS = ['studentId', 'name', 'photo', 'collegeName', 'department', 'rollNumber', 'mobile', 'guardianMobile'];
const DEVICE_FIELDS = 'deviceId status batteryLevel lastSeen isSimulation';

/** Resolve the `assignedDevice` body value (Mongo _id, deviceId, or empty) to a Device or null. */
async function resolveDevice(value) {
  if (value === undefined) return undefined; // not provided -> leave unchanged
  if (value === null || value === '') return null;
  const str = String(value).trim();
  const device = isObjectId(str) ? await Device.findById(str) : await Device.findOne({ deviceId: str.toUpperCase() });
  if (!device) throw ApiError.badRequest(`Device ${str} not found`);
  return device;
}

// GET /api/students?search=&collegeName=&department=&device=assigned|unassigned&page=&limit=
export async function getStudents(req, res) {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20, maxLimit: 200 });
  const filter = {};

  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    filter.$or = [{ name: rx }, { studentId: rx }, { rollNumber: rx }, { mobile: rx }, { guardianMobile: rx }];
  }
  if (req.query.collegeName) filter.collegeName = String(req.query.collegeName);
  if (req.query.department) filter.department = String(req.query.department);
  if (req.query.device === 'assigned') filter.assignedDevice = { $type: 'objectId' };
  if (req.query.device === 'unassigned') filter.assignedDevice = null;

  const [students, total, colleges, departments] = await Promise.all([
    Student.find(filter).populate('assignedDevice', DEVICE_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Student.countDocuments(filter),
    Student.distinct('collegeName'),
    Student.distinct('department'),
  ]);

  res.json({
    success: true,
    data: students,
    pagination: paginationMeta(page, limit, total),
    filters: { colleges: colleges.sort(), departments: departments.sort() },
  });
}

// GET /api/students/:id
export async function getStudent(req, res) {
  assertObjectId(req.params.id, 'student id');
  const student = await Student.findById(req.params.id).populate('assignedDevice', DEVICE_FIELDS);
  if (!student) throw ApiError.notFound('Student not found');
  res.json({ success: true, data: student });
}

// POST /api/students
export async function createStudent(req, res) {
  const data = pick(req.body, EDITABLE_FIELDS);
  const device = await resolveDevice(req.body?.assignedDevice);

  const student = new Student(data);
  await student.validate();
  if (device) assertAssignable(device, student); // check before saving anything

  await student.save();
  if (device) {
    try {
      await assignDevice(device, student);
    } catch (err) {
      await Student.deleteOne({ _id: student._id });
      throw err;
    }
  }

  const created = await Student.findById(student._id).populate('assignedDevice', DEVICE_FIELDS);
  res.status(201).json({ success: true, message: 'Student created', data: created });
}

// PUT /api/students/:id
export async function updateStudent(req, res) {
  assertObjectId(req.params.id, 'student id');
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound('Student not found');

  const newDevice = await resolveDevice(req.body?.assignedDevice);
  Object.assign(student, pick(req.body, EDITABLE_FIELDS));
  await student.validate();

  const currentDeviceId = student.assignedDevice ? String(student.assignedDevice) : null;
  const deviceChanged = newDevice !== undefined && (newDevice ? String(newDevice._id) : null) !== currentDeviceId;

  if (deviceChanged && newDevice && newDevice.studentId && !newDevice.studentId.equals(student._id)) {
    throw ApiError.conflict(`Device ${newDevice.deviceId} is already assigned to another student. Unassign it first.`);
  }

  await student.save();

  if (deviceChanged) {
    if (currentDeviceId) {
      const oldDevice = await Device.findById(currentDeviceId);
      if (oldDevice) await unassignDevice(oldDevice);
      student.assignedDevice = null;
    }
    if (newDevice) await assignDevice(newDevice, student);
  }

  const updated = await Student.findById(student._id).populate('assignedDevice', DEVICE_FIELDS);
  res.json({ success: true, message: 'Student updated', data: updated });
}

// DELETE /api/students/:id
export async function deleteStudent(req, res) {
  assertObjectId(req.params.id, 'student id');
  const student = await Student.findById(req.params.id);
  if (!student) throw ApiError.notFound('Student not found');

  // Free the device so it can be given to someone else. Location history is kept.
  await Device.updateMany({ studentId: student._id }, { $set: { studentId: null } });
  await student.deleteOne();
  res.json({ success: true, message: 'Student deleted' });
}
