import mongoose from 'mongoose';

const PHONE_REGEX = /^\+?[0-9]{10,15}$/;
// Photos are stored as compressed data URLs (resized in the browser) or an http(s) URL.
const PHOTO_MAX_LENGTH = 700000;

const studentSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Student ID must be at most 30 characters'],
      match: [/^[A-Z0-9_/-]+$/, 'Student ID may only contain letters, numbers, "-", "_" and "/"'],
    },
    name: { type: String, required: [true, 'Full name is required'], trim: true, maxlength: 100 },
    photo: {
      type: String,
      default: '',
      maxlength: [PHOTO_MAX_LENGTH, 'Photo is too large. Please use an image under ~500 KB'],
      validate: {
        validator: (v) => !v || /^data:image\/(png|jpe?g|webp);base64,/.test(v) || /^https?:\/\//.test(v),
        message: 'Photo must be a PNG/JPEG/WebP image',
      },
    },
    collegeName: { type: String, required: [true, 'School / College name is required'], trim: true, maxlength: 150 },
    department: { type: String, required: [true, 'Class / Department is required'], trim: true, maxlength: 100 },
    rollNumber: { type: String, required: [true, 'Roll number is required'], trim: true, maxlength: 30 },
    mobile: {
      type: String,
      trim: true,
      default: '',
      validate: { validator: (v) => !v || PHONE_REGEX.test(v), message: 'Student mobile must be 10-15 digits' },
    },
    guardianMobile: {
      type: String,
      required: [true, 'Parent / Guardian mobile is required'],
      trim: true,
      match: [PHONE_REGEX, 'Parent / Guardian mobile must be 10-15 digits'],
    },
    assignedDevice: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', default: null },
  },
  { timestamps: true }
);

// One device can belong to at most one student (enforced at DB level too).
studentSchema.index(
  { assignedDevice: 1 },
  { unique: true, partialFilterExpression: { assignedDevice: { $type: 'objectId' } } }
);
studentSchema.index({ collegeName: 1, department: 1 });
studentSchema.index({ createdAt: -1 });

studentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Student', studentSchema);
