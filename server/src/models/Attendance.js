import mongoose from 'mongoose';

const attendanceDaySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    work_date: { type: String, required: true, index: true }, // YYYY-MM-DD
    shift: { type: mongoose.Schema.Types.ObjectId, ref: 'ShiftPolicy', default: null },
    status: {
      type: String,
      enum: ['P', 'A', 'HD', 'L', 'WO', 'H', 'OD', 'CO', 'MIS'],
      default: 'MIS',
    },
    paid_units: { type: Number, default: 0.0 },
    in_time: { type: Date, default: null },
    out_time: { type: Date, default: null },
    worked_minutes: { type: Number, default: 0 },
    late_minutes: { type: Number, default: 0 },
    early_out_minutes: { type: Number, default: 0 },
    ot_minutes: { type: Number, default: 0 },
    approval_status: {
      type: String,
      enum: ['PROVISIONAL', 'PENDING', 'APPROVED', 'LOCKED'],
      default: 'PROVISIONAL',
    },
    is_locked: { type: Boolean, default: false },
    remarks: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
attendanceDaySchema.index({ employee: 1, work_date: 1 }, { unique: true });

const attendanceCorrectionSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    attendance_day: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AttendanceDay',
      required: true,
    },
    requested_in_time: { type: String, default: '' },
    requested_out_time: { type: String, default: '' },
    requested_status: {
      type: String,
      enum: ['P', 'A', 'HD', 'L', 'WO', 'H', 'OD', 'CO', 'MIS'],
      default: 'P',
    },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    reviewed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewed_at: { type: Date, default: null },
    remarks: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const AttendanceDay = mongoose.model('AttendanceDay', attendanceDaySchema);
export const AttendanceCorrection = mongoose.model(
  'AttendanceCorrection',
  attendanceCorrectionSchema
);
