import express from 'express';
import { AttendanceCorrection, AttendanceDay } from '../models/Attendance.js';
import Company from '../models/Company.js';
import { BiometricDevice, BiometricPunch } from '../models/Device.js';
import { Employee } from '../models/Employee.js';
import { LeaveApplication } from '../models/Leave.js';
import { PayrollRun } from '../models/Payroll.js';
import { ContractorDeployment } from '../models/Workforce.js';
import { requireAuth } from '../middleware/auth.js';
import { todayIsoDate } from '../utils/dateUtils.js';

const router = express.Router();

// GET /api/tenants/companies
router.get('/companies', requireAuth, async (_req, res, next) => {
  try {
    const companies = await Company.find({ status: 'ACTIVE' }).sort({ code: 1 });
    return res.json(companies);
  } catch (err) {
    return next(err);
  }
});

// POST /api/tenants/companies
router.post('/companies', requireAuth, async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const legal_name = String(req.body.legal_name || '').trim();
    const display_name = String(req.body.display_name || legal_name).trim();
    if (!code || !legal_name) {
      return res.status(400).json({ detail: 'Company code and legal name are required.' });
    }
    const exists = await Company.findOne({ code });
    if (exists) {
      return res.status(400).json({ detail: `Company code '${code}' already exists.` });
    }
    const comp = await Company.create({
      code,
      legal_name,
      display_name,
      address: req.body.address || '',
      phone: req.body.phone || '',
      email: req.body.email || '',
      financial_year: req.body.financial_year || '2026-2027',
      status: 'ACTIVE',
    });
    if (!req.user.company) {
      req.user.company = comp._id;
      await req.user.save();
    }
    return res.status(201).json(comp);
  } catch (err) {
    return next(err);
  }
});

// GET /api/tenants/dashboard
router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const company = req.company;
    const today = todayIsoDate();
    if (!company) {
      return res.json({ company: null, today, needs_setup: true });
    }

    const [
      onrollCount,
      contractorDeployments,
      presentToday,
      absentToday,
      leaveToday,
      missingPunchesToday,
      totalDevicesCount,
      onlineDevicesCount,
      pendingLeaves,
      pendingRegularizations,
      unmappedPunches,
      latestPayroll,
    ] = await Promise.all([
      Employee.countDocuments({
        company: company._id,
        employee_category: 'ONROLL',
        onroll_status: 'ACTIVE',
      }),
      ContractorDeployment.find({ company: company._id, status: 'ACTIVE' }),
      AttendanceDay.countDocuments({ company: company._id, work_date: today, status: 'P' }),
      AttendanceDay.countDocuments({ company: company._id, work_date: today, status: 'A' }),
      AttendanceDay.countDocuments({ company: company._id, work_date: today, status: 'L' }),
      AttendanceDay.countDocuments({
        company: company._id,
        work_date: today,
        status: 'MIS',
      }),
      BiometricDevice.countDocuments({ company: company._id }),
      BiometricDevice.countDocuments({ company: company._id, status: 'ACTIVE' }),
      LeaveApplication.find({ company: company._id, status: 'PENDING' })
        .populate('employee', 'first_name last_name employee_code')
        .populate('leave_type', 'code name')
        .limit(5),
      AttendanceCorrection.find({ company: company._id, status: 'PENDING' })
        .populate('employee', 'first_name last_name employee_code')
        .populate('attendance_day', 'work_date')
        .limit(5),
      BiometricPunch.find({ company: company._id, processing_status: 'UNMAPPED' })
        .populate('device', 'device_code')
        .limit(5),
      PayrollRun.findOne({ company: company._id }).sort({ period_start: -1 }),
    ]);

    const contractorCount = contractorDeployments.reduce(
      (sum, d) => sum + (d.deployed_count || 0),
      0
    );

    return res.json({
      company,
      today,
      total_headcount: onrollCount + contractorCount,
      onroll_count: onrollCount,
      contractor_count: contractorCount,
      present_today: presentToday,
      absent_today: absentToday,
      leave_today: leaveToday,
      missing_punches_today: missingPunchesToday,
      online_devices_count: onlineDevicesCount,
      total_devices_count: totalDevicesCount,
      latest_payroll: latestPayroll,
      pending_leaves: pendingLeaves,
      pending_regularizations: pendingRegularizations,
      unmapped_punches: unmappedPunches,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
