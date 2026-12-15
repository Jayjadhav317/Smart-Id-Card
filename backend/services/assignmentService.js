import Device from '../models/Device.js';
import Student from '../models/Student.js';
import ApiError from '../utils/ApiError.js';

/**
 * Check that `device` can be linked to `student` without stealing it from
 * someone else. Throws 409 on conflict.
 */
export function assertAssignable(device, student) {
  if (device.studentId && !device.studentId.equals(student._id)) {
    throw ApiError.conflict(`Device ${device.deviceId} is already assigned to another student. Unassign it first.`);
  }
  if (student.assignedDevice && !student.assignedDevice.equals(device._id)) {
    throw ApiError.conflict(`Student ${student.studentId} already has a device. Unassign it first.`);
  }
}

/** Remove the link between a device and whichever student holds it. */
export async function unassignDevice(device) {
  if (device.studentId) {
    await Student.updateOne({ _id: device.studentId, assignedDevice: device._id }, { $set: { assignedDevice: null } });
  }
  // Also clear any stale back-reference left on a student document.
  await Student.updateMany({ assignedDevice: device._id }, { $set: { assignedDevice: null } });
  device.studentId = null;
  await device.save();
  return device;
}

/**
 * Link a device and a student in both directions. Both sides also carry a
 * unique partial index, so the database rejects a double assignment even
 * under concurrent requests.
 */
export async function assignDevice(device, student) {
  assertAssignable(device, student);
  device.studentId = student._id;
  await device.save();
  try {
    student.assignedDevice = device._id;
    await student.save();
  } catch (err) {
    // Roll back the device side so the two documents stay consistent.
    await Device.updateOne({ _id: device._id }, { $set: { studentId: null } });
    throw err;
  }
  return device;
}

/** Load a device by Mongo _id or by its hardware deviceId (e.g. GPS001). */
export async function findDeviceByAnyId(id) {
  const value = String(id || '').trim();
  if (/^[a-f\d]{24}$/i.test(value)) {
    const byObjectId = await Device.findById(value);
    if (byObjectId) return byObjectId;
  }
  return Device.findOne({ deviceId: value.toUpperCase() });
}
