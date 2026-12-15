import Location from '../models/Location.js';
import Device from '../models/Device.js';
import ApiError from '../utils/ApiError.js';

const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;

/**
 * Validate a raw location payload (from hardware or the simulator).
 * Returns normalised numbers or throws a 400 with per-field errors.
 */
export function validateLocationPayload(body = {}) {
  const errors = {};
  const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

  const latitude = num(body.latitude);
  const longitude = num(body.longitude);
  const speed = body.speed === undefined ? 0 : num(body.speed);
  const batteryLevel = body.batteryLevel === undefined ? null : num(body.batteryLevel);

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) errors.latitude = 'Latitude must be between -90 and 90';
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    errors.longitude = 'Longitude must be between -180 and 180';
  if (latitude === 0 && longitude === 0) errors.latitude = 'Coordinates 0,0 indicate no GPS fix';
  if (!Number.isFinite(speed) || speed < 0 || speed > 300) errors.speed = 'Speed must be between 0 and 300 km/h';
  if (batteryLevel !== null && (!Number.isFinite(batteryLevel) || batteryLevel < 0 || batteryLevel > 100))
    errors.batteryLevel = 'Battery level must be between 0 and 100';

  let timestamp = new Date();
  if (body.timestamp !== undefined && body.timestamp !== null && body.timestamp !== '') {
    timestamp = new Date(body.timestamp);
    if (Number.isNaN(timestamp.getTime())) errors.timestamp = 'Timestamp must be a valid ISO 8601 date';
    else if (timestamp.getTime() - Date.now() > MAX_FUTURE_SKEW_MS) errors.timestamp = 'Timestamp is in the future';
  }

  if (Object.keys(errors).length) throw ApiError.badRequest(Object.values(errors)[0], errors);
  return { latitude, longitude, speed, batteryLevel, timestamp };
}

/**
 * Persist one location fix and refresh the device's lastSeen / battery.
 * Used by both real hardware (isSimulated=false) and the simulator (true).
 */
export async function recordLocation(device, payload, { isSimulated }) {
  const data = validateLocationPayload(payload);

  const location = await Location.create({
    deviceId: device.deviceId,
    studentId: device.studentId || null,
    ...data,
    isSimulated: Boolean(isSimulated),
  });

  // Only move lastSeen forward (late-arriving buffered fixes must not rewind it).
  const update = { lastSeen: data.timestamp };
  if (data.batteryLevel !== null) update.batteryLevel = Math.round(data.batteryLevel);
  await Device.updateOne(
    { _id: device._id, $or: [{ lastSeen: null }, { lastSeen: { $lte: data.timestamp } }] },
    { $set: update }
  );

  return location;
}

/**
 * Most recent location for one device (uses the deviceId+timestamp index).
 *
 * Only fixes received since the current device record was registered count, so a
 * re-registered device ID never inherits a deleted device's last position. Older
 * records are not touched and stay available in Location History.
 * `since` is the device's createdAt; pass it when the device is already loaded,
 * otherwise it is looked up. If no device with this ID exists any more, the latest
 * record is returned unfiltered (history lookups for deleted devices).
 */
export async function findLatestForDevice(deviceId, since) {
  const id = String(deviceId).trim().toUpperCase();
  const registeredAt =
    since !== undefined ? since : (await Device.findOne({ deviceId: id }).select('createdAt').lean())?.createdAt;

  const filter = { deviceId: id };
  if (registeredAt) filter.receivedAt = { $gte: registeredAt };
  return Location.findOne(filter).sort({ timestamp: -1 });
}

/**
 * Latest real (hardware) fix received within the last `withinMs`, or null.
 * Ignores fixes from before `since` (a deleted device that used the same ID).
 */
export function findRecentRealFix(deviceId, withinMs, since) {
  const cutoff = new Date(Math.max(Date.now() - withinMs, since ? new Date(since).getTime() : 0));
  return Location.findOne({ deviceId: String(deviceId).trim().toUpperCase(), isSimulated: false, receivedAt: { $gte: cutoff } })
    .sort({ receivedAt: -1 })
    .select('receivedAt')
    .lean();
}

/**
 * Latest fix for every device, joined with device and student info.
 * One indexed query per device keeps this fast as history grows.
 */
export async function getLatestLocations() {
  const devices = await Device.find()
    .populate('studentId', 'studentId name photo collegeName department rollNumber')
    .sort({ deviceId: 1 });

  return Promise.all(
    devices.map(async (device) => {
      const location = await findLatestForDevice(device.deviceId, device.createdAt ?? null);
      const { studentId: student, ...deviceJson } = device.toJSON();
      return { device: deviceJson, student: student || null, location: location ? location.toJSON() : null };
    })
  );
}
