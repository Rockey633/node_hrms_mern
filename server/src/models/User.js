import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = [
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'HR_MANAGER',
  'SITE_SUPERVISOR',
  'PAYROLL_MAKER',
  'PAYROLL_APPROVER',
  'EMPLOYEE',
  'AUDITOR',
];

export const ROLE_LABELS = {
  SAAS_SUPER_ADMIN: 'SaaS Super Admin',
  COMPANY_ADMIN: 'Company Admin',
  HR_MANAGER: 'HR Manager',
  SITE_SUPERVISOR: 'Site Supervisor',
  PAYROLL_MAKER: 'Payroll Maker',
  PAYROLL_APPROVER: 'Payroll Approver',
  EMPLOYEE: 'Employee',
  AUDITOR: 'Auditor',
};

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    username_lower: { type: String, unique: true, lowercase: true, trim: true },
    first_name: { type: String, default: '', trim: true },
    last_name: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    password_hash: { type: String, required: true },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'EMPLOYEE',
    },
    is_superuser: { type: Boolean, default: false },
    is_active: { type: Boolean, default: true },
    avatar: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

userSchema.pre('save', function (next) {
  if (this.username) {
    this.username = this.username.trim();
    this.username_lower = this.username.toLowerCase();
  }
  if (this.role === 'SAAS_SUPER_ADMIN') {
    this.is_superuser = true;
  }
  next();
});

userSchema.methods.checkPassword = async function (plain) {
  return bcrypt.compare(plain, this.password_hash);
};

userSchema.statics.hashPassword = async function (plain) {
  return bcrypt.hash(plain, 10);
};

userSchema.methods.getFullName = function () {
  return [this.first_name, this.last_name].filter(Boolean).join(' ').trim() || this.username;
};

userSchema.methods.isMaker = function () {
  return (
    this.is_superuser ||
    ['PAYROLL_MAKER', 'COMPANY_ADMIN', 'SAAS_SUPER_ADMIN'].includes(this.role)
  );
};

userSchema.methods.isApprover = function () {
  return (
    this.is_superuser ||
    ['PAYROLL_APPROVER', 'COMPANY_ADMIN', 'SAAS_SUPER_ADMIN'].includes(this.role)
  );
};

const User = mongoose.model('User', userSchema);
export default User;
