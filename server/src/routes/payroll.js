import express from 'express';
import { AttendanceDay } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import {
  EmployeeSalaryVersion,
  PayGroup,
  PayrollItem,
  PayrollRun,
  SalaryComponent,
} from '../models/Payroll.js';
import {
  nonEmployeeRequired,
  payrollMakerRequired,
  requireAuth,
} from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { daysBetweenInclusive, parseAndValidateDate } from '../utils/dateUtils.js';

const router = express.Router();

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// GET /api/payroll/dashboard
router.get('/dashboard', requireAuth, nonEmployeeRequired, async (req, res, next) => {
  try {
    if (!req.company) {
      return res.json({ pay_groups: [], runs: [], latest_run: null, components: [] });
    }
    const [payGroups, runs, components] = await Promise.all([
      PayGroup.find({ company: req.company._id }),
      PayrollRun.find({ company: req.company._id }).sort({ period_start: -1 }),
      SalaryComponent.find({ company: req.company._id }),
    ]);

    return res.json({
      pay_groups: payGroups,
      runs,
      latest_run: runs[0] || null,
      components,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payroll/process
router.post('/process', requireAuth, payrollMakerRequired, async (req, res, next) => {
  try {
    const { dateStr: startDate, isValid: sOk } = parseAndValidateDate(
      req.body.period_start
    );
    const { dateStr: endDate, isValid: eOk } = parseAndValidateDate(req.body.period_end);

    if (!sOk || !eOk || startDate > endDate) {
      return res.status(400).json({
        detail:
          'Invalid period dates! Year must be a 4-digit number (1900-2099) in YYYY-MM-DD format without scripts or emojis.',
      });
    }

    const daysInPeriod = daysBetweenInclusive(startDate, endDate);
    let run = await PayrollRun.findOne({
      company: req.company._id,
      period_start: startDate,
      period_end: endDate,
    });
    if (run && run.status === 'LOCKED') {
      return res.status(400).json({
        detail:
          'This payroll run is already LOCKED. Only authorized reopen can modify it.',
        run_id: String(run._id),
      });
    }
    if (!run) {
      run = await PayrollRun.create({
        company: req.company._id,
        pay_group: req.body.pay_group_id || null,
        period_start: startDate,
        period_end: endDate,
        created_by: req.user._id,
        status: 'PREVIEW',
      });
    }

    await PayrollItem.deleteMany({ payroll_run: run._id });

    const activeEmployees = await Employee.find({
      company: req.company._id,
      onroll_status: 'ACTIVE',
    });

    let totGross = 0;
    let totDed = 0;
    let totNet = 0;

    for (const emp of activeEmployees) {
      const attRecords = await AttendanceDay.find({
        company: req.company._id,
        employee: emp._id,
        work_date: { $gte: startDate, $lte: endDate },
      });

      const paidUnitsSum = attRecords.reduce((s, r) => s + Number(r.paid_units || 0), 0);
      let paidDays;
      let lopDays;
      if (paidUnitsSum === 0 && attRecords.length === 0) {
        paidDays = daysInPeriod;
        lopDays = 0;
      } else {
        paidDays = paidUnitsSum;
        lopDays = Math.max(0, daysInPeriod - paidDays);
      }

      const salVer = await EmployeeSalaryVersion.findOne({ employee: emp._id }).sort({
        effective_from: -1,
      });
      const baseMonthly = salVer ? Number(salVer.gross_monthly) : 30000;

      const earnedGross =
        daysInPeriod > 0 ? (baseMonthly * paidDays) / daysInPeriod : baseMonthly;
      const basic = earnedGross * 0.5;
      const hra = earnedGross * 0.3;
      const special = earnedGross - (basic + hra);

      const pfWage = Math.min(basic, 15000);
      const pfDeduction = Math.round(pfWage * 0.12);
      const ptDeduction = earnedGross > 15000 ? 200 : 0;
      const totalEmpDed = pfDeduction + ptDeduction;
      const netPay = earnedGross - totalEmpDed;

      await PayrollItem.create({
        payroll_run: run._id,
        employee: emp._id,
        paid_days: round2(paidDays),
        lop_days: round2(lopDays),
        gross: round2(earnedGross),
        deductions: round2(totalEmpDed),
        net: round2(netPay),
        lines: [
          {
            component_code: 'BASIC',
            description: 'Basic Salary',
            amount: round2(basic),
            line_type: 'EARNING',
          },
          {
            component_code: 'HRA',
            description: 'House Rent Allowance',
            amount: round2(hra),
            line_type: 'EARNING',
          },
          {
            component_code: 'SPL_ALLW',
            description: 'Special Allowance',
            amount: round2(special),
            line_type: 'EARNING',
          },
          {
            component_code: 'PF',
            description: 'Provident Fund (12%)',
            amount: round2(pfDeduction),
            line_type: 'DEDUCTION',
          },
          {
            component_code: 'PT',
            description: 'Professional Tax',
            amount: round2(ptDeduction),
            line_type: 'DEDUCTION',
          },
        ],
      });

      totGross += earnedGross;
      totDed += totalEmpDed;
      totNet += netPay;
    }

    run.total_gross = round2(totGross);
    run.total_deductions = round2(totDed);
    run.total_net = round2(totNet);
    run.status = 'PREVIEW';
    await run.save();

    return res.status(201).json({
      detail: `Payroll preview calculated for ${activeEmployees.length} employees. Ready for maker review.`,
      run,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/payroll/runs/:id
router.get('/runs/:id', requireAuth, nonEmployeeRequired, async (req, res, next) => {
  try {
    const run = await PayrollRun.findOne({
      _id: req.params.id,
      company: req.company._id,
    })
      .populate('created_by', 'username first_name last_name')
      .populate('approved_by', 'username first_name last_name');
    if (!run) return res.status(404).json({ detail: 'Payroll run not found.' });

    const items = await PayrollItem.find({ payroll_run: run._id }).populate(
      'employee',
      'employee_code first_name last_name bank_name account_number ifsc_code'
    );

    return res.json({ run, items });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payroll/runs/:id/action (Maker-Checker)
router.post('/runs/:id/action', requireAuth, async (req, res, next) => {
  try {
    const run = await PayrollRun.findOne({
      _id: req.params.id,
      company: req.company._id,
    });
    if (!run) return res.status(404).json({ detail: 'Payroll run not found.' });

    if (
      ['AUDITOR', 'EMPLOYEE', 'SITE_SUPERVISOR'].includes(req.user.role) &&
      !req.user.is_superuser
    ) {
      return res.status(403).json({
        detail: 'Permission Denied: Your role is not authorized to execute payroll actions.',
      });
    }

    const action = String(req.body.action || '').toUpperCase();
    if (action === 'SUBMIT_FOR_APPROVAL') {
      if (!req.user.isMaker()) {
        return res.status(403).json({
          detail: 'Only Payroll Makers or Admins can submit payroll for approval.',
        });
      }
      run.status = 'MAKER_SUBMITTED';
      await run.save();
      return res.json({
        detail: 'Payroll run submitted to Approver for Maker-Checker review.',
        run,
      });
    }

    if (action === 'APPROVE_AND_LOCK') {
      if (!req.user.isApprover()) {
        return res.status(403).json({
          detail:
            'Maker-Checker violation: Only designated Payroll Approvers can approve and lock payroll.',
        });
      }
      run.status = 'LOCKED';
      run.approved_by = req.user._id;
      run.locked_at = new Date();
      await run.save();
      await logAudit({
        actor: req.user,
        action: 'PAYROLL_LOCK',
        entityType: 'PayrollRun',
        entityId: run._id,
        company: run.company,
        req,
      });
      return res.json({
        detail: 'Payroll successfully APPROVED and LOCKED! Ready for bank transfer and payslips.',
        run,
      });
    }

    if (action === 'REOPEN') {
      if (!req.user.isApprover() && req.user.role !== 'COMPANY_ADMIN') {
        return res.status(403).json({
          detail: 'Only Payroll Approver or Company Admin can reopen a payroll run.',
        });
      }
      const reason = String(req.body.reopen_reason || '').trim();
      if (!reason) {
        return res.status(400).json({
          detail: 'Reopening a locked payroll requires an explicit audit reason.',
        });
      }
      run.status = 'REOPENED';
      run.reopen_reason = reason;
      await run.save();
      await logAudit({
        actor: req.user,
        action: 'PAYROLL_REOPEN',
        entityType: 'PayrollRun',
        entityId: run._id,
        company: run.company,
        afterData: { reopen_reason: reason },
        req,
      });
      return res.json({
        detail: `Payroll reopened for adjustment. Reason: ${reason}`,
        run,
      });
    }

    return res.status(400).json({ detail: 'Invalid payroll action.' });
  } catch (err) {
    return next(err);
  }
});

// GET /api/payroll/my-payslips
router.get('/my-payslips', requireAuth, async (req, res, next) => {
  try {
    const emp = await Employee.findOne({
      company: req.company?._id,
      $or: [
        { user: req.user._id },
        ...(req.user.email ? [{ email: req.user.email }] : []),
      ],
    });
    if (!emp) return res.json({ employee: null, payslips: [] });

    const items = await PayrollItem.find({ employee: emp._id }).populate('payroll_run');
    const lockedItems = items
      .filter((i) => i.payroll_run && i.payroll_run.status === 'LOCKED')
      .sort((a, b) =>
        b.payroll_run.period_start.localeCompare(a.payroll_run.period_start)
      );

    return res.json({ employee: emp, payslips: lockedItems });
  } catch (err) {
    return next(err);
  }
});

// GET /api/payroll/payslip/:itemId
router.get('/payslip/:itemId', requireAuth, async (req, res, next) => {
  try {
    const item = await PayrollItem.findById(req.params.itemId)
      .populate('payroll_run')
      .populate({
        path: 'employee',
        populate: [
          { path: 'department', select: 'name' },
          { path: 'designation', select: 'name' },
        ],
      });

    if (!item || !item.payroll_run || String(item.payroll_run.company) !== String(req.company?._id)) {
      return res.status(404).json({ detail: 'Payslip not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && !req.user.is_superuser) {
      const own = await Employee.findOne({
        company: req.company._id,
        $or: [
          { user: req.user._id },
          ...(req.user.email ? [{ email: req.user.email }] : []),
        ],
      });
      if (!own || String(item.employee._id) !== String(own._id)) {
        return res.status(403).json({
          detail: 'Access Denied: You are only permitted to view your own payslip.',
        });
      }
    }

    return res.json({
      company: req.company,
      item,
      employee: item.employee,
      run: item.payroll_run,
      earnings: (item.lines || []).filter((l) => l.line_type === 'EARNING'),
      deductions: (item.lines || []).filter((l) => l.line_type === 'DEDUCTION'),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
