import mongoose from 'mongoose';

const contractorSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    contractor_code: { type: String, required: true, maxlength: 50 },
    company_name: { type: String, required: true, maxlength: 200 },
    contact_person: { type: String, required: true, maxlength: 100 },
    phone: { type: String, required: true, maxlength: 20 },
    email: { type: String, default: '' },
    pan: { type: String, default: '' },
    gst_number: { type: String, default: '' },
    license_number: { type: String, default: '' },
    status: {
      type: String,
      enum: ['ACTIVE', 'BLACKLISTED', 'INACTIVE'],
      default: 'ACTIVE',
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);
contractorSchema.index({ company: 1, contractor_code: 1 }, { unique: true });

const contractorDeploymentSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  contractor: { type: mongoose.Schema.Types.ObjectId, ref: 'Contractor', required: true },
  site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true },
  trade: { type: String, required: true },
  deployed_count: { type: Number, default: 1 },
  daily_billable_rate: { type: Number, default: 500 },
  start_date: { type: String, required: true },
  end_date: { type: String, default: '' },
  status: { type: String, default: 'ACTIVE' },
});

const manpowerRequirementSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site', required: true },
    trade_or_role: { type: String, required: true },
    required_count: { type: Number, required: true },
    fulfilled_count: { type: Number, default: 0 },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ['OPEN', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CLOSED'],
      default: 'OPEN',
    },
    due_date: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: false } }
);

export const Contractor = mongoose.model('Contractor', contractorSchema);
export const ContractorDeployment = mongoose.model(
  'ContractorDeployment',
  contractorDeploymentSchema
);
export const ManpowerRequirement = mongoose.model(
  'ManpowerRequirement',
  manpowerRequirementSchema
);
