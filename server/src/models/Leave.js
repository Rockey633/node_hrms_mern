import mongoose from 'mongoose';

const leaveTypeSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  code: { type: String, required: true, maxlength: 20 },
  name: { type: String, required: true, maxlength: 100 },
  annual_quota: { type: Number, default: 12 },
  carry_forward_max: { type: Number, default: 5 },
  is_paid: { type: Boolean, default: true },
});
leaveTypeSchema.index({ company: 1, code: 1 }, { unique: true });

const leaveBalanceSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  leave_type: { type: mongoose.Schema.Types.ObjectId, ref: 'LeaveType', required: true },
  year: { type: Number, default: 2026 },
  opening: { type: Number, default: 0 },
  credited: { type: Number, default: 12 },
  used: { type: Number, default: 0 },
  closing: { type: Number, default: 12 },
});
leaveBalanceSchema.index({ employee: 1, leave_type: 1, year: 1 }, { unique: true });

leaveBalanceSchema.pre('save', function (next) {
  this.closing = Number(this.opening) + Number(this.credited) - Number(this.used);
  next();
});

const leaveApplicationSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    leave_type: { type: mongoose.Schema.Types.ObjectId, ref: 'LeaveType', required: true },
    from_date: { type: String, required: true }, // YYYY-MM-DD
    to_date: { type: String, required: true }, // YYYY-MM-DD
    total_days: { type: Number, default: 1 },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
    },
    approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approved_at: { type: Date, default: null },
    rejection_reason: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const LeaveType = mongoose.model('LeaveType', leaveTypeSchema);
export const LeaveBalance = mongoose.model('LeaveBalance', leaveBalanceSchema);
export const LeaveApplication = mongoose.model('LeaveApplication', leaveApplicationSchema);
