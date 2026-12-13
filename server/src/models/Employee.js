import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    employee_code: { type: String, required: true, maxlength: 50 },

    first_name: { type: String, required: true, maxlength: 100 },
    middle_name: { type: String, default: '', maxlength: 100 },
    last_name: { type: String, default: '', maxlength: 100 },
    date_of_birth: { type: String, default: '' },
    gender: { type: String, enum: ['M', 'F', 'O'], default: 'M' },
    photograph: { type: String, default: '' },

    mobile: { type: String, default: '9999999999', maxlength: 20 },
    email: { type: String, default: '' },
    current_address: { type: String, default: '' },
    permanent_address: { type: String, default: '' },
    emergency_contact_name: { type: String, default: '' },
    emergency_contact_phone: { type: String, default: '' },

    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    designation: { type: mongoose.Schema.Types.ObjectId, ref: 'Designation', default: null },
    site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', default: null },
    default_shift: { type: mongoose.Schema.Types.ObjectId, ref: 'ShiftPolicy', default: null },
    employee_category: {
      type: String,
      enum: ['ONROLL', 'CONTRACTOR', 'TRAINEE', 'CONSULTANT'],
      default: 'ONROLL',
    },
    joining_date: { type: String, required: true }, // YYYY-MM-DD

    onroll_status: {
      type: String,
      enum: ['DRAFT', 'PROBATION', 'ACTIVE', 'NOTICE_PERIOD', 'EXITED', 'SUSPENDED'],
      default: 'ACTIVE',
    },
    notice_period_days: { type: Number, default: 30 },

    pay_group_name: { type: String, default: 'Standard Monthly' },
    salary_structure_name: { type: String, default: 'Regular Executive CTC' },
    wage_type: { type: String, default: 'Monthly Fixed' },
    bank_payment_preference: {
      type: String,
      enum: ['BANK_TRANSFER', 'CHEQUE', 'CASH'],
      default: 'BANK_TRANSFER',
    },
    bank_name: { type: String, default: '' },
    account_number: { type: String, default: '' },
    ifsc_code: { type: String, default: '' },

    pan_number: { type: String, default: '' },
    uan_number: { type: String, default: '' },
    esic_ip_number: { type: String, default: '' },

    device_employee_code: { type: String, default: '' },
    face_descriptor: { type: String, default: '' },
    face_enrolled_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);
employeeSchema.index({ company: 1, employee_code: 1 }, { unique: true });

employeeSchema.methods.getFullName = function () {
  return [this.first_name, this.middle_name, this.last_name].filter(Boolean).join(' ').trim();
};

employeeSchema.methods.getMaskedBank = function () {
  if (this.account_number && this.account_number.length > 4) {
    return 'X'.repeat(this.account_number.length - 4) + this.account_number.slice(-4);
  }
  return this.account_number || 'N/A';
};

employeeSchema.methods.getMaskedPan = function () {
  if (this.pan_number && this.pan_number.length === 10) {
    return `${this.pan_number.slice(0, 2)}XXXXX${this.pan_number.slice(-3)}`;
  }
  return this.pan_number || 'N/A';
};

const employeeDocumentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    document_type: {
      type: String,
      enum: ['APPOINTMENT', 'ID_PROOF', 'ADDRESS_PROOF', 'EDUCATION', 'RELIEVING', 'OTHER'],
      default: 'OTHER',
    },
    title: { type: String, default: 'Document' },
    file_url: { type: String, default: '' },
    verified_by: { type: String, default: '' },
    verified_at: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

const employmentHistorySchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    change_type: {
      type: String,
      enum: ['PROMOTION', 'TRANSFER', 'SALARY_REVISION', 'STATUS_CHANGE'],
      required: true,
    },
    effective_date: { type: String, required: true },
    before_value: { type: String, default: '' },
    after_value: { type: String, default: '' },
    remarks: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const Employee = mongoose.model('Employee', employeeSchema);
export const EmployeeDocument = mongoose.model('EmployeeDocument', employeeDocumentSchema);
export const EmploymentHistory = mongoose.model('EmploymentHistory', employmentHistorySchema);
