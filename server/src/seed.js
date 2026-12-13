import 'dotenv/config';
import mongoose from 'mongoose';
import { AttendanceDay } from './models/Attendance.js';
import Company from './models/Company.js';
import { BiometricDevice, BiometricPunch, BiometricUserMap } from './models/Device.js';
import { Employee } from './models/Employee.js';
import {
  ComplianceFiling,
  PrivateDocument,
  StatutoryRule,
  SubscriptionPlan,
  TenantSubscription,
} from './models/Governance.js';
import { LeaveType } from './models/Leave.js';
import {
  Branch,
  Department,
  Designation,
  HolidayCalendar,
  ShiftPolicy,
  Site,
} from './models/Organization.js';
import {
  EmployeeSalaryVersion,
  PayGroup,
  PayrollItem,
  PayrollRun,
  SalaryComponent,
} from './models/Payroll.js';
import User from './models/User.js';
import { Contractor, ContractorDeployment, ManpowerRequirement } from './models/Workforce.js';
import { todayIsoDate } from './utils/dateUtils.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hram_pro';

export async function seedDatabase() {
  console.log('Seeding HRAM Professional MERN Blueprint Data...');

  // 1. Companies
  let c1 = await Company.findOne({ code: 'ACME01' });
  if (!c1) {
    c1 = await Company.create({
      code: 'ACME01',
      legal_name: 'Acme Infrastructure Private Limited',
      display_name: 'Acme Infrastructure',
      address: 'Plot 42, Bandra Kurla Complex, Mumbai, Maharashtra 400051',
      email: 'hr@acme-infra.in',
      phone: '+91 22 2840 5500',
      financial_year: '2026-2027',
      status: 'ACTIVE',
    });
  }

  let c2 = await Company.findOne({ code: 'APEX01' });
  if (!c2) {
    c2 = await Company.create({
      code: 'APEX01',
      legal_name: 'Apex Engineering Corporation Ltd.',
      display_name: 'Apex Engineering',
      address: 'Sector 62, Electronic City, Noida, Uttar Pradesh 201301',
      email: 'admin@apex-eng.in',
      phone: '+91 120 455 8899',
      financial_year: '2026-2027',
      status: 'ACTIVE',
    });
  }

  // 2. Super Admin
  let adminUser = await User.findOne({ username_lower: 'admin' });
  if (!adminUser) {
    adminUser = await User.create({
      username: 'admin',
      first_name: 'System',
      last_name: 'Administrator',
      email: 'admin@hram-pro.com',
      password_hash: await User.hashPassword('admin123'),
      role: 'SAAS_SUPER_ADMIN',
      is_superuser: true,
      is_active: true,
      company: c1._id,
    });
    console.log('Created Super Admin user: admin / admin123');
  }

  // 3. Organization Masters
  let bMum = await Branch.findOne({ company: c1._id, code: 'BR_MUM' });
  if (!bMum) {
    bMum = await Branch.create({
      company: c1._id,
      code: 'BR_MUM',
      name: 'Mumbai Corporate Office',
      state: 'Maharashtra',
      contact_person: 'A. K. Verma',
    });
  }
  if (!(await Branch.findOne({ company: c1._id, code: 'BR_DEL' }))) {
    await Branch.create({
      company: c1._id,
      code: 'BR_DEL',
      name: 'Delhi Regional Office',
      state: 'Delhi NCR',
      contact_person: 'S. Mehra',
    });
  }

  let deptEng = await Department.findOne({ company: c1._id, code: 'DEP_ENG' });
  if (!deptEng) {
    deptEng = await Department.create({
      company: c1._id,
      code: 'DEP_ENG',
      name: 'Civil & Project Engineering',
      cost_centre: 'CC_ENG_101',
    });
  }
  if (!(await Department.findOne({ company: c1._id, code: 'DEP_HR' }))) {
    await Department.create({
      company: c1._id,
      code: 'DEP_HR',
      name: 'Human Resources & Admin',
      cost_centre: 'CC_HR_201',
    });
  }
  let deptOps = await Department.findOne({ company: c1._id, code: 'DEP_OPS' });
  if (!deptOps) {
    deptOps = await Department.create({
      company: c1._id,
      code: 'DEP_OPS',
      name: 'Site Operations & Machinery',
      cost_centre: 'CC_OPS_301',
    });
  }

  let desIncharge = await Designation.findOne({ company: c1._id, code: 'DES_INCHARGE' });
  if (!desIncharge) {
    desIncharge = await Designation.create({
      company: c1._id,
      code: 'DES_INCHARGE',
      name: 'Site In-Charge / Project Head',
      grade: 'Grade M1',
      level: 'Executive',
    });
  }
  let desEng = await Designation.findOne({ company: c1._id, code: 'DES_SR_ENG' });
  if (!desEng) {
    desEng = await Designation.create({
      company: c1._id,
      code: 'DES_SR_ENG',
      name: 'Senior Structural Engineer',
      grade: 'Grade E2',
      level: 'Technical',
    });
  }
  let desHrExec = await Designation.findOne({ company: c1._id, code: 'DES_HREXEC' });
  if (!desHrExec) {
    desHrExec = await Designation.create({
      company: c1._id,
      code: 'DES_HREXEC',
      name: 'HR Operations Executive',
      grade: 'Grade E1',
      level: 'Administrative',
    });
  }

  let siteMetro = await Site.findOne({ company: c1._id, site_code: 'SITE_METRO' });
  if (!siteMetro) {
    siteMetro = await Site.create({
      company: c1._id,
      branch: bMum._id,
      site_code: 'SITE_METRO',
      name: 'Metro Line 4 Elevated Corridor',
      project: 'Urban Rail Infrastructure',
      client: 'MMRDA',
      site_in_charge: 'Rajesh Sharma',
      status: 'ACTIVE',
    });
  }
  let siteCoastal = await Site.findOne({ company: c1._id, site_code: 'SITE_COAST' });
  if (!siteCoastal) {
    siteCoastal = await Site.create({
      company: c1._id,
      branch: bMum._id,
      site_code: 'SITE_COAST',
      name: 'Coastal Highway Package 2',
      project: 'Expressway Link',
      client: 'MCGM',
      site_in_charge: 'Vikram Rane',
      status: 'ACTIVE',
    });
  }

  let shGen = await ShiftPolicy.findOne({ company: c1._id, code: 'SHIFT_GEN' });
  if (!shGen) {
    shGen = await ShiftPolicy.create({
      company: c1._id,
      code: 'SHIFT_GEN',
      name: 'General Day Shift (09:00 - 18:00)',
      start_time: '09:00',
      end_time: '18:00',
      grace_minutes: 15,
      break_duration_minutes: 60,
      cross_midnight: false,
      weekly_off: 'SUN',
    });
  }
  let shNight = await ShiftPolicy.findOne({ company: c1._id, code: 'SHIFT_NIGHT' });
  if (!shNight) {
    shNight = await ShiftPolicy.create({
      company: c1._id,
      code: 'SHIFT_NIGHT',
      name: 'Night Site Shift (20:00 - 05:00 Cross-Midnight)',
      start_time: '20:00',
      end_time: '05:00',
      grace_minutes: 20,
      break_duration_minutes: 45,
      cross_midnight: true,
      weekly_off: 'MON',
    });
  }

  for (const [hDate, hName] of [
    ['2026-01-26', 'Republic Day'],
    ['2026-08-15', 'Independence Day'],
    ['2026-10-02', 'Gandhi Jayanti'],
  ]) {
    if (!(await HolidayCalendar.findOne({ company: c1._id, holiday_date: hDate, name: hName }))) {
      await HolidayCalendar.create({
        company: c1._id,
        holiday_date: hDate,
        name: hName,
        is_paid: true,
      });
    }
  }

  // 4. Biometric Devices
  let dev1 = await BiometricDevice.findOne({ company: c1._id, device_code: 'BIO_GATE_01' });
  if (!dev1) {
    dev1 = await BiometricDevice.create({
      company: c1._id,
      site: siteMetro._id,
      device_code: 'BIO_GATE_01',
      vendor: 'eSSL Security',
      model: 'BioPro 5000',
      serial_no: 'ESSL-2026-9811',
      connection_type: 'HTTP_PUSH',
      status: 'ACTIVE',
      api_key: 'dev-key-biopro-metro-gate-1',
    });
  }
  if (!(await BiometricDevice.findOne({ company: c1._id, device_code: 'BIO_HQ_01' }))) {
    await BiometricDevice.create({
      company: c1._id,
      device_code: 'BIO_HQ_01',
      vendor: 'ZKTeco',
      model: 'SenseFace 7A',
      serial_no: 'ZK-HQ-2026-4421',
      connection_type: 'HTTP_PUSH',
      status: 'ACTIVE',
      api_key: 'dev-key-zkteco-hq-turnstile',
    });
  }

  // 5. PayGroup & Salary Components
  let pg = await PayGroup.findOne({ company: c1._id, name: 'Standard Monthly' });
  if (!pg) {
    pg = await PayGroup.create({
      company: c1._id,
      name: 'Standard Monthly',
      frequency: 'MONTHLY',
      cut_off_day: 25,
      payment_day: 1,
    });
  }
  for (const [code, name, type, formula] of [
    ['BASIC', 'Basic Salary', 'EARNING', 'ATTENDANCE_PRORATED'],
    ['HRA', 'House Rent Allowance (HRA)', 'EARNING', 'PERCENTAGE_OF_BASIC'],
    ['SPL_ALLW', 'Special Allowance', 'EARNING', 'FIXED'],
    ['PF', 'Provident Fund (PF)', 'DEDUCTION', 'FIXED'],
    ['PT', 'Professional Tax (PT)', 'DEDUCTION', 'FIXED'],
  ]) {
    if (!(await SalaryComponent.findOne({ company: c1._id, code }))) {
      await SalaryComponent.create({
        company: c1._id,
        code,
        name,
        earning_or_deduction: type,
        formula_type: formula,
      });
    }
  }

  // 6. Leave Types
  for (const [code, name, quota] of [
    ['CL', 'Casual Leave', 12],
    ['SL', 'Sick Leave', 10],
    ['EL', 'Earned Leave', 15],
  ]) {
    if (!(await LeaveType.findOne({ company: c1._id, code }))) {
      await LeaveType.create({
        company: c1._id,
        code,
        name,
        annual_quota: quota,
        is_paid: true,
      });
    }
  }

  // 7. Contractors & Deployments
  let cont1 = await Contractor.findOne({ company: c1._id, contractor_code: 'CONT_SHREE' });
  if (!cont1) {
    cont1 = await Contractor.create({
      company: c1._id,
      contractor_code: 'CONT_SHREE',
      company_name: 'Shree Ram Manpower Services',
      contact_person: 'R. K. Tiwari',
      phone: '+91 98200 11223',
      email: 'shreeram.manpower@gmail.com',
      pan: 'AAECS4512K',
      gst_number: '27AAECS4512K1Z8',
    });
    await ContractorDeployment.create({
      company: c1._id,
      contractor: cont1._id,
      site: siteMetro._id,
      trade: 'Certified Electrician',
      deployed_count: 12,
      daily_billable_rate: 850,
      start_date: '2026-01-01',
    });
    await ContractorDeployment.create({
      company: c1._id,
      contractor: cont1._id,
      site: siteMetro._id,
      trade: 'Mason & Scaffolding Specialist',
      deployed_count: 28,
      daily_billable_rate: 650,
      start_date: '2026-01-01',
    });
    await ManpowerRequirement.create({
      company: c1._id,
      site: siteMetro._id,
      trade_or_role: 'Safety Supervisor',
      required_count: 4,
      fulfilled_count: 2,
      priority: 'HIGH',
      status: 'PARTIALLY_FULFILLED',
      due_date: '2026-12-31',
    });
  }

  // 8. Employees
  const empSeed = [
    {
      employee_code: 'EMP001',
      first_name: 'Rajesh',
      last_name: 'Sharma',
      gender: 'M',
      mobile: '+91 98210 55441',
      email: 'rajesh.sharma@acme-infra.in',
      branch: bMum._id,
      department: deptEng._id,
      designation: desIncharge._id,
      site: siteMetro._id,
      default_shift: shGen._id,
      joining_date: '2021-06-01',
      bank_name: 'HDFC Bank',
      account_number: '50100445588991',
      ifsc_code: 'HDFC0000240',
      pan_number: 'ABCPS1234D',
      uan_number: '100889922331',
      esic_ip_number: '3122998877',
      device_employee_code: '101',
      gross_monthly: 65000,
    },
    {
      employee_code: 'EMP002',
      first_name: 'Priya',
      last_name: 'Patel',
      gender: 'F',
      mobile: '+91 98199 44332',
      email: 'priya.patel@acme-infra.in',
      branch: bMum._id,
      department: deptEng._id,
      designation: desEng._id,
      site: siteMetro._id,
      default_shift: shGen._id,
      joining_date: '2023-02-15',
      bank_name: 'State Bank of India',
      account_number: '309988442211',
      ifsc_code: 'SBIN0001824',
      pan_number: 'BGTPP9876C',
      uan_number: '101223344556',
      esic_ip_number: '3144556677',
      device_employee_code: '102',
      gross_monthly: 45000,
    },
    {
      employee_code: 'EMP003',
      first_name: 'Amit',
      last_name: 'Kumar',
      gender: 'M',
      mobile: '+91 98330 77889',
      email: 'amit.kumar@acme-infra.in',
      branch: bMum._id,
      department: deptOps._id,
      designation: desHrExec._id,
      site: siteCoastal._id,
      default_shift: shNight._id,
      joining_date: '2024-07-10',
      bank_name: 'ICICI Bank',
      account_number: '002101554433',
      ifsc_code: 'ICIC0000021',
      pan_number: 'CPAPK3321M',
      uan_number: '101998877665',
      esic_ip_number: '3199887766',
      device_employee_code: '103',
      gross_monthly: 32000,
    },
  ];

  const emps = [];
  for (const data of empSeed) {
    const { gross_monthly, ...empFields } = data;
    let emp = await Employee.findOne({ company: c1._id, employee_code: data.employee_code });
    if (!emp) {
      emp = await Employee.create({ company: c1._id, ...empFields });
      await EmployeeSalaryVersion.create({
        employee: emp._id,
        pay_group: pg._id,
        effective_from: '2026-01-01',
        gross_monthly,
        ctc_annual: gross_monthly * 12,
      });
    }
    emps.push({ emp, gross_monthly });
  }

  // Device maps & today's attendance
  const [e1, e2, e3] = emps.map((x) => x.emp);
  if (!(await BiometricUserMap.findOne({ device: dev1._id, device_user_code: '101' }))) {
    await BiometricUserMap.create({
      device: dev1._id,
      device_user_code: '101',
      employee: e1._id,
    });
  }
  const today = todayIsoDate();
  const inTs = new Date(`${today}T03:38:00Z`);
  const outTs = new Date(`${today}T12:45:00Z`);
  const hash1 = BiometricPunch.generateHash(dev1.device_code, '101', inTs.toISOString(), 'EVT001');
  if (!(await BiometricPunch.findOne({ payload_hash: hash1 }))) {
    await BiometricPunch.create({
      company: c1._id,
      device: dev1._id,
      device_user_code: '101',
      employee: e1._id,
      punch_at_utc: inTs,
      punch_type: 'IN',
      source_event_id: 'EVT001',
      payload_hash: hash1,
      processing_status: 'PROCESSED',
    });
  }
  for (const [emp, st, units, mins] of [
    [e1, 'P', 1, 547],
    [e2, 'P', 1, 510],
    [e3, 'A', 0, 0],
  ]) {
    if (!(await AttendanceDay.findOne({ employee: emp._id, work_date: today }))) {
      await AttendanceDay.create({
        company: c1._id,
        employee: emp._id,
        work_date: today,
        shift: emp.default_shift,
        status: st,
        paid_units: units,
        in_time: st === 'P' ? inTs : null,
        out_time: st === 'P' ? outTs : null,
        worked_minutes: mins,
        approval_status: st === 'P' ? 'APPROVED' : 'PROVISIONAL',
      });
    }
  }

  // Sample Locked Payroll Run
  let pRun = await PayrollRun.findOne({
    company: c1._id,
    period_start: '2026-11-01',
    period_end: '2026-11-30',
  });
  if (!pRun) {
    pRun = await PayrollRun.create({
      company: c1._id,
      pay_group: pg._id,
      period_start: '2026-11-01',
      period_end: '2026-11-30',
      status: 'LOCKED',
      created_by: adminUser._id,
      approved_by: adminUser._id,
      locked_at: new Date(),
      total_gross: 142000,
      total_deductions: 6000,
      total_net: 136000,
    });
    for (const { emp, gross_monthly } of emps) {
      await PayrollItem.create({
        payroll_run: pRun._id,
        employee: emp._id,
        paid_days: 30,
        lop_days: 0,
        gross: gross_monthly,
        deductions: 2000,
        net: gross_monthly - 2000,
        lines: [
          { component_code: 'BASIC', description: 'Basic Pay', amount: gross_monthly * 0.5, line_type: 'EARNING' },
          { component_code: 'HRA', description: 'HRA Allowance', amount: gross_monthly * 0.3, line_type: 'EARNING' },
          { component_code: 'SPL_ALLW', description: 'Special Allowance', amount: gross_monthly * 0.2, line_type: 'EARNING' },
          { component_code: 'PF', description: 'Provident Fund (PF)', amount: 1800, line_type: 'DEDUCTION' },
          { component_code: 'PT', description: 'Professional Tax (PT)', amount: 200, line_type: 'DEDUCTION' },
        ],
      });
    }
  }

  // Statutory Rules & Subscription
  if (!(await StatutoryRule.findOne({ company: c1._id, rule_type: 'PF' }))) {
    await StatutoryRule.create({
      company: c1._id,
      rule_type: 'PF',
      name: 'EPF Standard (12% up to 15k)',
      employee_rate: 12,
      employer_rate: 12,
      wage_ceiling: 15000,
    });
    await StatutoryRule.create({
      company: c1._id,
      rule_type: 'ESI',
      name: 'ESIC Health Coverage',
      employee_rate: 0.75,
      employer_rate: 3.25,
      wage_ceiling: 21000,
    });
    await ComplianceFiling.create({
      company: c1._id,
      filing_type: 'EPF ECR Return',
      period: 'Nov 2026',
      due_date: '2026-12-15',
      status: 'ACKNOWLEDGED',
      acknowledgement_no: 'TRRN-20261215-8821',
    });
  }

  let planPro = await SubscriptionPlan.findOne({ code: 'PLAN_PRO' });
  if (!planPro) {
    planPro = await SubscriptionPlan.create({
      name: 'HRAM Professional Enterprise Tier',
      code: 'PLAN_PRO',
      max_employees: 500,
      max_devices: 20,
      monthly_price: 7999,
      features_summary:
        'Multi-Company Tenancy, Biometric Integration, Payroll Engine, Muster Roll, Private Document Vault',
    });
  }
  if (!(await TenantSubscription.findOne({ company: c1._id }))) {
    await TenantSubscription.create({
      company: c1._id,
      plan: planPro._id,
      end_date: '2027-12-31',
      status: 'ACTIVE',
    });
  }
  if (!(await PrivateDocument.findOne({ company: c1._id }))) {
    await PrivateDocument.create({
      company: c1._id,
      employee: e1._id,
      title: 'Appointment Letter - EMP001',
      category: 'OFFER_LETTER',
      private_file_key: 'vault-acme-emp001-offer',
      is_encrypted: true,
    });
  }

  console.log('Seed complete! Default login: admin / admin123');
}

const isDirect = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirect) {
  mongoose
    .connect(MONGODB_URI)
    .then(() => seedDatabase())
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
