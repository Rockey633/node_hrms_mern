import mongoose from 'mongoose';

const branchSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    code: { type: String, required: true, maxlength: 20 },
    name: { type: String, required: true, maxlength: 150 },
    address: { type: String, default: '' },
    state: { type: String, default: '' },
    contact_person: { type: String, default: '' },
    status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
branchSchema.index({ company: 1, code: 1 }, { unique: true });

const departmentSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    code: { type: String, required: true, maxlength: 20 },
    name: { type: String, required: true, maxlength: 150 },
    cost_centre: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
departmentSchema.index({ company: 1, code: 1 }, { unique: true });

const designationSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    code: { type: String, required: true, maxlength: 20 },
    name: { type: String, required: true, maxlength: 150 },
    grade: { type: String, default: '' },
    level: { type: String, default: '' },
    job_category: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
designationSchema.index({ company: 1, code: 1 }, { unique: true });

const siteSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
    site_code: { type: String, required: true, maxlength: 30 },
    name: { type: String, required: true, maxlength: 200 },
    project: { type: String, default: '' },
    address: { type: String, default: '' },
    client: { type: String, default: '' },
    site_in_charge: { type: String, default: '' },
    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'SUSPENDED'], default: 'ACTIVE' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
siteSchema.index({ company: 1, site_code: 1 }, { unique: true });

const shiftPolicySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    code: { type: String, required: true, maxlength: 20 },
    name: { type: String, required: true, maxlength: 100 },
    start_time: { type: String, required: true }, // HH:MM
    end_time: { type: String, required: true }, // HH:MM
    grace_minutes: { type: Number, default: 15 },
    break_duration_minutes: { type: Number, default: 60 },
    paid_break: { type: Boolean, default: false },
    cross_midnight: { type: Boolean, default: false },
    weekly_off: {
      type: String,
      enum: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      default: 'SUN',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
shiftPolicySchema.index({ company: 1, code: 1 }, { unique: true });

const holidayCalendarSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  holiday_date: { type: String, required: true }, // YYYY-MM-DD
  name: { type: String, required: true },
  location_applicability: { type: String, default: 'All Locations' },
  holiday_type: {
    type: String,
    enum: ['MANDATORY', 'OPTIONAL'],
    default: 'MANDATORY',
  },
  is_paid: { type: Boolean, default: true },
});
holidayCalendarSchema.index({ company: 1, holiday_date: 1, name: 1 }, { unique: true });

const approvalWorkflowSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  request_type: {
    type: String,
    enum: ['LEAVE', 'ATTENDANCE_CORRECTION', 'SALARY_REVISION', 'EXIT_CLEARANCE'],
    required: true,
  },
  approver_role: { type: String, required: true },
  sequence_order: { type: Number, default: 1 },
  escalation_hours: { type: Number, default: 48 },
  delegation_allowed: { type: Boolean, default: true },
});

export const Branch = mongoose.model('Branch', branchSchema);
export const Department = mongoose.model('Department', departmentSchema);
export const Designation = mongoose.model('Designation', designationSchema);
export const Site = mongoose.model('Site', siteSchema);
export const ShiftPolicy = mongoose.model('ShiftPolicy', shiftPolicySchema);
export const HolidayCalendar = mongoose.model('HolidayCalendar', holidayCalendarSchema);
export const ApprovalWorkflow = mongoose.model('ApprovalWorkflow', approvalWorkflowSchema);
