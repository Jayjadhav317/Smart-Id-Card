import Student from '../models/Student.js';
import Device from '../models/Device.js';
import Location from '../models/Location.js';
import settings from '../config/settings.js';
import { getSimulationStatus } from '../services/simulationService.js';

// GET /api/dashboard/stats
export async function getStats(_req, res) {
  const onlineSince = new Date(Date.now() - settings.deviceOfflineAfterMs);

  const [
    totalStudents,
    totalIdCards,
    totalDevices,
    onlineDevices,
    recentLocations,
    recentStudents,
    devices,
    lastLocation,
    totalLocations,
  ] = await Promise.all([
    Student.countDocuments(),
    // A "registered ID card" is a student record linked to a GPS device (the physical smart card).
    Student.countDocuments({ assignedDevice: { $type: 'objectId' } }),
    Device.countDocuments(),
    Device.countDocuments({ lastSeen: { $gte: onlineSince } }),
    Location.find().sort({ timestamp: -1 }).limit(8).populate('studentId', 'studentId name'),
    Student.find().sort({ createdAt: -1 }).limit(5).select('studentId name collegeName department photo createdAt'),
    Device.find().sort({ lastSeen: -1, createdAt: -1 }).limit(8).populate('studentId', 'studentId name'),
    Location.findOne().sort({ timestamp: -1 }).select('timestamp deviceId isSimulated'),
    Location.estimatedDocumentCount(),
  ]);

  res.json({
    success: true,
    data: {
      counts: {
        totalStudents,
        totalIdCards,
        totalDevices,
        onlineDevices,
        offlineDevices: totalDevices - onlineDevices,
        totalLocations,
        runningSimulations: getSimulationStatus().running.length,
      },
      lastLocationUpdate: lastLocation,
      recentLocations,
      recentStudents,
      devices,
      offlineAfterMs: settings.deviceOfflineAfterMs,
    },
  });
}
