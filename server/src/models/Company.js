import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
    legal_name: { type: String, required: true, trim: true, maxlength: 255 },
    display_name: { type: String, required: true, trim: true, maxlength: 255 },
    address: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    logo: { type: String, default: '' },
    financial_year: { type: String, default: '2026-2027' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const Company = mongoose.model('Company', companySchema);
export default Company;
