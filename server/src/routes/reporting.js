import express from 'express';
import { AttendanceDay } from '../models/Attendance.js';
import { BiometricDevice, DeviceSyncLog } from '../models/Device.js';
import { Employee } from '../models/Employee.js';
import { PayrollItem, PayrollRun } from '../models/Payroll.js';
import {
  nonEmployeeRequired,
  requireAuth,
  roleRequired,
  supervisorOrAdminRequired,
} from '../middleware/auth.js';
import { sanitizeYearMonth } from '../utils/dateUtils.js';

const router = express.Router();

const MONTH_NAMES = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function escapeCsv(val) {
  const s = String(val ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function buildMusterData(companyId, year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const daysRange = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const startD = `${year}-${String(month).padStart(2, '0')}-01`;
  const endD = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(
    2,
    '0'
  )}`;

  const [employees, records] = await Promise.all([
    Employee.find({ company: companyId, onroll_status: 'ACTIVE' }).sort({
      employee_code: 1,
    }),
    AttendanceDay.find({
      company: companyId,
      work_date: { $gte: startD, $lte: endD },
    }),
  ]);

  const attMap = new Map();
  for (const r of records) {
    const dayNum = parseInt(String(r.work_date).split('-')[2], 10);
    attMap.set(`${r.employee}_${dayNum}`, r.status);
  }

  const musterData = employees.map((emp) => {
    const days = [];
    let pCount = 0;
    let aCount = 0;
    let lCount = 0;
    let woCount = 0;
    for (const d of daysRange) {
      const st = attMap.get(`${emp._id}_${d}`) || '-';
      days.push(st);
      if (st === 'P') pCount += 1;
      else if (st === 'A') aCount += 1;
      else if (st === 'L') lCount += 1;
      else if (st === 'WO') woCount += 1;
    }
    return {
      employee: {
        id: String(emp._id),
        employee_code: emp.employee_code,
        full_name: emp.getFullName(),
      },
      days,
      present_total: pCount,
      absent_total: aCount,
      leave_total: lCount,
      weekly_off_total: woCount,
    };
  });

  return { daysRange, musterData };
}

// GET /api/reporting/muster-roll
router.get('/muster-roll', requireAuth, nonEmployeeRequired, async (req, res, next) => {
  try {
    const { year, month, isValid } = sanitizeYearMonth(
      req.query.year,
      req.query.month
    );
    if (!req.company) {
      return res.json({
        year,
        month,
        month_name: MONTH_NAMES[month],
        is_valid: isValid,
        days_range: [],
        muster_data: [],
      });
    }
    const { daysRange, musterData } = await buildMusterData(
      req.company._id,
      year,
      month
    );
    return res.json({
      year,
      month,
      month_name: MONTH_NAMES[month],
      is_valid: isValid,
      days_range: daysRange,
      muster_data: musterData,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/reporting/muster-roll.csv
router.get(
  '/muster-roll.csv',
  requireAuth,
  nonEmployeeRequired,
  async (req, res, next) => {
    try {
      const { year, month } = sanitizeYearMonth(req.query.year, req.query.month);
      const { daysRange, musterData } = await buildMusterData(
        req.company._id,
        year,
        month
      );
      const header = [
        'Emp Code',
        'Employee Name',
        ...daysRange.map(String),
        'Total Present',
        'Total Absent',
        'Total Leave',
      ];
      const rows = [header.map(escapeCsv).join(',')];
      for (const r of musterData) {
        rows.push(
          [
            r.employee.employee_code,
            r.employee.full_name,
            ...r.days,
            r.present_total,
            r.absent_total,
            r.leave_total,
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Muster_Roll_${month}_${year}.csv"`
      );
      return res.send(rows.join('\r\n'));
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/reporting/bank-advice
router.get(
  '/bank-advice',
  requireAuth,
  roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_APPROVER', 'AUDITOR'),
  async (req, res, next) => {
    try {
      const latestRun = await PayrollRun.findOne({ company: req.company._id }).sort({
        period_start: -1,
      });
      if (!latestRun) {
        return res.json({ latest_run: null, items: [] });
      }
      const items = await PayrollItem.find({ payroll_run: latestRun._id }).populate(
        'employee'
      );
      return res.json({
        latest_run: latestRun,
        items: items.map((it) => ({
          id: String(it._id),
          employee_code: it.employee.employee_code,
          employee_name: it.employee.getFullName(),
          bank_name: it.employee.bank_name || 'N/A',
          masked_account: it.employee.getMaskedBank(),
          ifsc_code: it.employee.ifsc_code || 'N/A',
          net: it.net,
          payment_status: 'READY_FOR_NEFT',
        })),
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/reporting/bank-advice.csv
router.get(
  '/bank-advice.csv',
  requireAuth,
  roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_APPROVER', 'AUDITOR'),
  async (req, res, next) => {
    try {
      const latestRun = await PayrollRun.findOne({ company: req.company._id }).sort({
        period_start: -1,
      });
      const items = latestRun
        ? await PayrollItem.find({ payroll_run: latestRun._id }).populate('employee')
        : [];
      const rows = [
        [
          'Emp Code',
          'Employee Name',
          'Bank Name',
          'Account Number (Masked)',
          'IFSC Code',
          'Net Amount (INR)',
          'Payment Status',
        ]
          .map(escapeCsv)
          .join(','),
      ];
      for (const it of items) {
        rows.push(
          [
            it.employee.employee_code,
            it.employee.getFullName(),
            it.employee.bank_name || 'N/A',
            it.employee.getMaskedBank(),
            it.employee.ifsc_code || 'N/A',
            Number(it.net).toFixed(2),
            'READY_FOR_NEFT',
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="Bank_Advice_${latestRun?.period_start || 'latest'}.csv"`
      );
      return res.send(rows.join('\r\n'));
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/reporting/payroll-register
router.get(
  '/payroll-register',
  requireAuth,
  roleRequired(
    'SAAS_SUPER_ADMIN',
    'COMPANY_ADMIN',
    'PAYROLL_MAKER',
    'PAYROLL_APPROVER',
    'AUDITOR'
  ),
  async (req, res, next) => {
    try {
      const latestRun = await PayrollRun.findOne({ company: req.company._id }).sort({
        period_start: -1,
      });
      const items = latestRun
        ? await PayrollItem.find({ payroll_run: latestRun._id }).populate(
            'employee',
            'employee_code first_name last_name'
          )
        : [];
      return res.json({ latest_run: latestRun, items });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/reporting/device-sync
router.get(
  '/device-sync',
  requireAuth,
  supervisorOrAdminRequired,
  async (req, res, next) => {
    try {
      const devices = await BiometricDevice.find({ company: req.company._id }).select('_id');
      const syncLogs = await DeviceSyncLog.find({
        device: { $in: devices.map((d) => d._id) },
      })
        .populate('device', 'device_code vendor model')
        .sort({ sync_time: -1 })
        .limit(50);
      return res.json({ sync_logs: syncLogs });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
