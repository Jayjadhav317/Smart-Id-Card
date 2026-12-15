import mongoose from 'mongoose';
import settings from '../config/settings.js';

export const DEVICE_STATUSES = ['active', 'inactive', 'maintenance'];

const deviceSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: [true, 'Device ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      match: [/^[A-Z0-9_-]{3,32}$/, 'Device ID must be 3-32 characters (letters, numbers, "-" or "_")'],
    },
    // The student this device (smart ID card) is assigned to.
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', default: null },
    // Administrative status. Online/offline is derived from lastSeen (see isOnline).
    status: { type: String, enum: { values: DEVICE_STATUSES, message: 'Invalid device status' }, default: 'active' },
    batteryLevel: { type: Number, min: 0, max: 100, default: null },
    lastSeen: { type: Date, default: null },
    // True while a backend GPS simulation is running for this device.
    isSimulation: { type: Boolean, default: false },
    // SHA-256 hash of the device API key used by real hardware. Never returned.
    apiKeyHash: { type: String, select: false },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

deviceSchema.index(
  { studentId: 1 },
  { unique: true, partialFilterExpression: { studentId: { $type: 'objectId' } } }
);
deviceSchema.index({ lastSeen: -1 });

deviceSchema.virtual('isOnline').get(function isOnline() {
  return Boolean(this.lastSeen) && Date.now() - new Date(this.lastSeen).getTime() <= settings.deviceOfflineAfterMs;
});

deviceSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.apiKeyHash;
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

export default mongoose.model('Device', deviceSchema);
