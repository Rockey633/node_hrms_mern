import crypto from 'node:crypto';
import mongoose from 'mongoose';

const biometricDeviceSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', default: null },
    device_code: { type: String, required: true, maxlength: 50 },
    vendor: { type: String, default: 'eSSL / ZKTeco' },
    model: { type: String, default: 'BioPro 5000' },
    serial_no: { type: String, required: true },
    connection_type: {
      type: String,
      enum: ['HTTP_PUSH', 'LAN_SDK', 'CLOUD_API', 'FILE_IMPORT'],
      default: 'HTTP_PUSH',
    },
    ip_address: { type: String, default: '' },
    port: { type: Number, default: 4370 },
    timezone: { type: String, default: 'Asia/Kolkata' },
    api_key: { type: String, default: () => crypto.randomUUID() },
    last_sync_at: { type: Date, default: null },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'ERROR', 'MAINTENANCE'],
      default: 'ACTIVE',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
biometricDeviceSchema.index({ company: 1, device_code: 1 }, { unique: true });

const biometricUserMapSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'BiometricDevice', required: true },
  device_user_code: { type: String, required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  is_active: { type: Boolean, default: true },
});
biometricUserMapSchema.index({ device: 1, device_user_code: 1 }, { unique: true });

const biometricPunchSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'BiometricDevice', required: true },
  device_user_code: { type: String, required: true, index: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  punch_at_utc: { type: Date, required: true, index: true },
  punch_type: {
    type: String,
    enum: ['IN', 'OUT', 'CHECK', 'UNKNOWN'],
    default: 'CHECK',
  },
  received_at: { type: Date, default: Date.now },
  source_event_id: { type: String, default: '' },
  payload_hash: { type: String, required: true, unique: true },
  raw_payload: { type: String, default: '' },
  processing_status: {
    type: String,
    enum: ['PENDING', 'PROCESSED', 'UNMAPPED', 'DUPLICATE', 'ERROR'],
    default: 'PENDING',
  },
  error_message: { type: String, default: '' },
});

biometricPunchSchema.statics.generateHash = function (
  deviceCode,
  userCode,
  timestampStr,
  eventId = ''
) {
  const raw = `${deviceCode}:${userCode}:${timestampStr}:${eventId}`;
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
};

const deviceSyncLogSchema = new mongoose.Schema({
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'BiometricDevice', required: true },
  sync_time: { type: Date, default: Date.now },
  received_count: { type: Number, default: 0 },
  duplicate_count: { type: Number, default: 0 },
  failed_count: { type: Number, default: 0 },
  status: { type: String, default: 'SUCCESS' },
  log_details: { type: String, default: '' },
});

export const BiometricDevice = mongoose.model('BiometricDevice', biometricDeviceSchema);
export const BiometricUserMap = mongoose.model('BiometricUserMap', biometricUserMapSchema);
export const BiometricPunch = mongoose.model('BiometricPunch', biometricPunchSchema);
export const DeviceSyncLog = mongoose.model('DeviceSyncLog', deviceSyncLogSchema);
