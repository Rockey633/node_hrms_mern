import mongoose from 'mongoose';

const statutoryRuleSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  rule_type: {
    type: String,
    enum: ['PF', 'ESI', 'PT', 'TDS', 'LWF'],
    required: true,
  },
  name: { type: String, required: true },
  employee_rate: { type: Number, default: 12.0 },
  employer_rate: { type: Number, default: 12.0 },
  wage_ceiling: { type: Number, default: 15000.0 },
  is_active: { type: Boolean, default: true },
});

const complianceFilingSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  filing_type: { type: String, required: true },
  period: { type: String, required: true },
  due_date: { type: String, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'GENERATED', 'FILED', 'ACKNOWLEDGED'],
    default: 'PENDING',
  },
  acknowledgement_no: { type: String, default: '' },
  filed_date: { type: String, default: '' },
  notes: { type: String, default: '' },
});

const privateDocumentSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        'EMPLOYEE_KYC',
        'OFFER_LETTER',
        'PAYSLIP',
        'COMPLIANCE',
        'CONTRACTOR',
        'OTHER',
      ],
      default: 'OTHER',
    },
    file_url: { type: String, default: '' },
    private_file_key: { type: String, unique: true, required: true },
    is_encrypted: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: 'uploaded_at', updatedAt: false } }
);

const auditLogSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actor_username: { type: String, default: 'system' },
    action: {
      type: String,
      enum: [
        'CREATE',
        'UPDATE',
        'DELETE',
        'LOGIN',
        'PAYROLL_LOCK',
        'PAYROLL_REOPEN',
        'ATTENDANCE_OVERRIDE',
        'EXPORT_DATA',
      ],
      required: true,
    },
    entity_type: { type: String, required: true },
    entity_id: { type: String, default: '' },
    before_json: { type: String, default: '' },
    after_json: { type: String, default: '' },
    ip_address: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

const subscriptionPlanSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  max_employees: { type: Number, default: 100 },
  max_devices: { type: Number, default: 5 },
  monthly_price: { type: Number, default: 4999.0 },
  features_summary: {
    type: String,
    default: 'Full HRAM, Biometric Integration, Attendance Roster, Multi-company, Payroll Engine',
  },
});

const tenantSubscriptionSchema = new mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    unique: true,
  },
  plan: { type: mongoose.Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
  start_date: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  end_date: { type: String, required: true },
  status: {
    type: String,
    enum: ['ACTIVE', 'TRIAL', 'EXPIRED', 'SUSPENDED'],
    default: 'ACTIVE',
  },
});

export const StatutoryRule = mongoose.model('StatutoryRule', statutoryRuleSchema);
export const ComplianceFiling = mongoose.model('ComplianceFiling', complianceFilingSchema);
export const PrivateDocument = mongoose.model('PrivateDocument', privateDocumentSchema);
export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
export const TenantSubscription = mongoose.model(
  'TenantSubscription',
  tenantSubscriptionSchema
);
