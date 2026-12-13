import mongoose from 'mongoose';

const payGroupSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, required: true },
  frequency: {
    type: String,
    enum: ['MONTHLY', 'WEEKLY', 'FORTNIGHTLY'],
    default: 'MONTHLY',
  },
  cut_off_day: { type: Number, default: 25 },
  payment_day: { type: Number, default: 1 },
});
payGroupSchema.index({ company: 1, name: 1 }, { unique: true });

const salaryComponentSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  code: { type: String, required: true },
  name: { type: String, required: true },
  earning_or_deduction: {
    type: String,
    enum: ['EARNING', 'DEDUCTION', 'CONTRIBUTION'],
    default: 'EARNING',
  },
  taxable_flag: { type: Boolean, default: true },
  formula_type: {
    type: String,
    enum: ['FIXED', 'PERCENTAGE_OF_BASIC', 'ATTENDANCE_PRORATED', 'VARIABLE'],
    default: 'ATTENDANCE_PRORATED',
  },
});
salaryComponentSchema.index({ company: 1, code: 1 }, { unique: true });

const employeeSalaryVersionSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  pay_group: { type: mongoose.Schema.Types.ObjectId, ref: 'PayGroup', default: null },
  effective_from: { type: String, required: true }, // YYYY-MM-DD
  effective_to: { type: String, default: '' },
  currency: { type: String, default: 'INR' },
  ctc_annual: { type: Number, default: 360000 },
  gross_monthly: { type: Number, default: 30000 },
});

const payrollRunSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    pay_group: { type: mongoose.Schema.Types.ObjectId, ref: 'PayGroup', default: null },
    period_start: { type: String, required: true }, // YYYY-MM-DD
    period_end: { type: String, required: true }, // YYYY-MM-DD
    status: {
      type: String,
      enum: ['DRAFT', 'PREVIEW', 'MAKER_SUBMITTED', 'APPROVED', 'LOCKED', 'REOPENED'],
      default: 'DRAFT',
    },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    locked_at: { type: Date, default: null },
    reopen_reason: { type: String, default: '' },
    total_gross: { type: Number, default: 0 },
    total_deductions: { type: Number, default: 0 },
    total_net: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
payrollRunSchema.index({ company: 1, period_start: 1, period_end: 1 });

const payrollItemLineSchema = new mongoose.Schema(
  {
    component_code: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, default: 0 },
    line_type: { type: String, enum: ['EARNING', 'DEDUCTION'], default: 'EARNING' },
  },
  { _id: true }
);

const payrollItemSchema = new mongoose.Schema({
  payroll_run: { type: mongoose.Schema.Types.ObjectId, ref: 'PayrollRun', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  paid_days: { type: Number, default: 30 },
  lop_days: { type: Number, default: 0 },
  ot_hours: { type: Number, default: 0 },
  gross: { type: Number, default: 0 },
  deductions: { type: Number, default: 0 },
  net: { type: Number, default: 0 },
  remarks: { type: String, default: '' },
  lines: [payrollItemLineSchema],
});
payrollItemSchema.index({ payroll_run: 1, employee: 1 }, { unique: true });

export const PayGroup = mongoose.model('PayGroup', payGroupSchema);
export const SalaryComponent = mongoose.model('SalaryComponent', salaryComponentSchema);
export const EmployeeSalaryVersion = mongoose.model(
  'EmployeeSalaryVersion',
  employeeSalaryVersionSchema
);
export const PayrollRun = mongoose.model('PayrollRun', payrollRunSchema);
export const PayrollItem = mongoose.model('PayrollItem', payrollItemSchema);
