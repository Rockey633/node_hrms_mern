import express from 'express';
import { AttendanceDay } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { LeaveApplication, LeaveType } from '../models/Leave.js';
import { hrOrAdminRequired, requireAuth } from '../middleware/auth.js';
import {
  daysBetweenInclusive,
  eachDateInclusive,
  parseAndValidateDate,
} from '../utils/dateUtils.js';

const router = express.Router();

async function getOwnEmployee(req) {
  if (!req.company || !req.user) return null;
  return Employee.findOne({
    company: req.company._id,
    $or: [
      { user: req.user._id },
      ...(req.user.email ? [{ email: req.user.email }] : []),
    ],
  });
}

// GET /api/leave
router.get('/', requireAuth, async (req, res, next) => {
  try {
    if (!req.company) {
      return res.json({
        leave_types: [],
        applications: [],
        pending_count: 0,
        approved_count: 0,
      });
    }

    const isEmployee = req.user.role === 'EMPLOYEE' && !req.user.is_superuser;
    const appFilter = { company: req.company._id };
    if (isEmployee) {
      const own = await getOwnEmployee(req);
      if (!own) {
        return res.json({
          leave_types: [],
          applications: [],
          pending_count: 0,
          approved_count: 0,
        });
      }
      appFilter.employee = own._id;
    }

    const [leaveTypes, applications] = await Promise.all([
      LeaveType.find({ company: req.company._id }),
      LeaveApplication.find(appFilter)
        .populate('employee', 'employee_code first_name last_name')
        .populate('leave_type', 'code name is_paid')
        .sort({ created_at: -1 }),
    ]);

    return res.json({
      leave_types: leaveTypes,
      applications,
      pending_count: applications.filter((a) => a.status === 'PENDING').length,
      approved_count: applications.filter((a) => a.status === 'APPROVED').length,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/leave/apply
router.post('/apply', requireAuth, async (req, res, next) => {
  try {
    if (!req.company) {
      return res.status(400).json({ detail: 'Select an active organization first.' });
    }
    const isEmployee = req.user.role === 'EMPLOYEE' && !req.user.is_superuser;
    const own = isEmployee ? await getOwnEmployee(req) : null;
    if (isEmployee && !own) {
      return res.status(400).json({
        detail: 'Your user account is not linked to an employee profile. Please contact HR.',
      });
    }

    const empId = isEmployee ? own._id : req.body.employee_id;
    const leaveTypeId = req.body.leave_type_id;
    const { dateStr: fromDate, isValid: fOk } = parseAndValidateDate(req.body.from_date);
    const { dateStr: toDate, isValid: tOk } = parseAndValidateDate(req.body.to_date);

    if (!fOk || !tOk || fromDate > toDate) {
      return res.status(400).json({
        detail:
          'Invalid leave dates! Year must be a 4-digit number (1900-2099) in YYYY-MM-DD format without scripts or emojis.',
      });
    }

    const totalDays = daysBetweenInclusive(fromDate, toDate);
    const app = await LeaveApplication.create({
      company: req.company._id,
      employee: empId,
      leave_type: leaveTypeId,
      from_date: fromDate,
      to_date: toDate,
      total_days: totalDays,
      reason: String(req.body.reason || ''),
      status: 'PENDING',
    });

    return res.status(201).json(app);
  } catch (err) {
    return next(err);
  }
});

// POST /api/leave/:id/action
router.post('/:id/action', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const leaveApp = await LeaveApplication.findOne({
      _id: req.params.id,
      company: req.company._id,
    })
      .populate('leave_type')
      .populate('employee');
    if (!leaveApp) {
      return res.status(404).json({ detail: 'Leave application not found.' });
    }

    const action = String(req.body.action || '').toUpperCase();
    if (action === 'APPROVE') {
      leaveApp.status = 'APPROVED';
      leaveApp.approved_by = req.user._id;
      leaveApp.approved_at = new Date();
      await leaveApp.save();

      const paidUnits = leaveApp.leave_type?.is_paid ? 1.0 : 0.0;
      for (const dateStr of eachDateInclusive(leaveApp.from_date, leaveApp.to_date)) {
        await AttendanceDay.findOneAndUpdate(
          {
            company: req.company._id,
            employee: leaveApp.employee._id,
            work_date: dateStr,
          },
          {
            $set: {
              status: 'L',
              paid_units: paidUnits,
              approval_status: 'APPROVED',
              remarks: `Approved Leave (${leaveApp.leave_type?.code || 'LEAVE'})`,
            },
          },
          { upsert: true }
        );
      }
      return res.json({
        detail: `Leave application approved and synced with attendance.`,
        application: leaveApp,
      });
    }

    if (action === 'REJECT') {
      leaveApp.status = 'REJECTED';
      leaveApp.rejection_reason =
        req.body.rejection_reason || 'Rejected by administrator';
      await leaveApp.save();
      return res.json({ detail: 'Leave application rejected.', application: leaveApp });
    }

    return res.status(400).json({ detail: 'Invalid action.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
