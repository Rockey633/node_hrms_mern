import express from 'express';
import { AttendanceCorrection, AttendanceDay } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { hrOrAdminRequired, requireAuth, resolveTenant } from '../middleware/auth.js';
import { parseAndValidateDate, todayIsoDate } from '../utils/dateUtils.js';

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

// GET /api/attendance/daily?date=YYYY-MM-DD
router.get('/daily', requireAuth, async (req, res, next) => {
  try {
    const rawDate = req.query.date;
    const { dateStr: selectedDate, isValid } = parseAndValidateDate(rawDate);
    if (!req.company) {
      return res.json({
        selected_date: selectedDate,
        is_valid_date: isValid,
        rows: [],
        summary: { P: 0, A: 0, HD: 0, L: 0, MIS: 0 },
      });
    }

    let empFilter = { company: req.company._id, onroll_status: 'ACTIVE' };
    if (req.user.role === 'EMPLOYEE' && !req.user.is_superuser) {
      const own = await getOwnEmployee(req);
      if (!own) {
        return res.json({
          selected_date: selectedDate,
          is_valid_date: isValid,
          rows: [],
          summary: { P: 0, A: 0, HD: 0, L: 0, MIS: 0 },
        });
      }
      empFilter._id = own._id;
    }

    const [employees, records] = await Promise.all([
      Employee.find(empFilter)
        .populate('department', 'name')
        .populate('designation', 'name')
        .populate('default_shift', 'name')
        .sort({ employee_code: 1 }),
      AttendanceDay.find({ company: req.company._id, work_date: selectedDate }).populate(
        'shift',
        'name'
      ),
    ]);

    const recMap = new Map(records.map((r) => [String(r.employee), r]));
    const summary = {
      P: records.filter((r) => r.status === 'P').length,
      A: records.filter((r) => r.status === 'A').length,
      HD: records.filter((r) => r.status === 'HD').length,
      L: records.filter((r) => r.status === 'L').length,
      MIS: records.filter((r) => r.status === 'MIS').length,
    };

    const rows = employees.map((emp) => {
      const att = recMap.get(String(emp._id)) || null;
      return {
        employee: {
          id: String(emp._id),
          employee_code: emp.employee_code,
          full_name: emp.getFullName(),
          department: emp.department?.name || 'General',
          designation: emp.designation?.name || 'Staff',
          default_shift: emp.default_shift?.name || 'General Shift',
        },
        attendance: att
          ? {
              id: String(att._id),
              status: att.status,
              paid_units: att.paid_units,
              in_time: att.in_time,
              out_time: att.out_time,
              worked_minutes: att.worked_minutes,
              late_minutes: att.late_minutes,
              approval_status: att.approval_status,
              remarks: att.remarks,
            }
          : null,
      };
    });

    return res.json({
      selected_date: selectedDate,
      is_valid_date: isValid,
      date_warning:
        rawDate && !isValid
          ? 'Invalid date format received. Date must be in YYYY-MM-DD format with a 4-digit year (1900-2099) and month (01-12).'
          : '',
      rows,
      summary,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/attendance/corrections
router.get('/corrections', requireAuth, async (req, res, next) => {
  try {
    if (!req.company) return res.json([]);
    const filter = { company: req.company._id };
    if (req.user.role === 'EMPLOYEE' && !req.user.is_superuser) {
      const own = await getOwnEmployee(req);
      if (!own) return res.json([]);
      filter.employee = own._id;
    }

    const corrections = await AttendanceCorrection.find(filter)
      .populate('employee', 'employee_code first_name last_name')
      .populate('attendance_day', 'work_date status')
      .sort({ created_at: -1 });

    return res.json(corrections);
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/regularize/:attDayId
router.post('/regularize/:attDayId', requireAuth, async (req, res, next) => {
  try {
    const attDay = await AttendanceDay.findOne({
      _id: req.params.attDayId,
      company: req.company._id,
    });
    if (!attDay) {
      return res.status(404).json({ detail: 'Attendance record not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && !req.user.is_superuser) {
      const own = await getOwnEmployee(req);
      if (!own || String(attDay.employee) !== String(own._id)) {
        return res.status(403).json({
          detail: 'Access Denied: You can only regularize your own attendance records.',
        });
      }
    }

    const corr = await AttendanceCorrection.create({
      company: req.company._id,
      employee: attDay.employee,
      attendance_day: attDay._id,
      requested_status: req.body.status || 'P',
      reason: String(req.body.reason || 'Regularization requested'),
      status: 'PENDING',
    });
    return res.status(201).json(corr);
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/corrections/:id/review
router.post('/corrections/:id/review', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const corr = await AttendanceCorrection.findOne({
      _id: req.params.id,
      company: req.company._id,
    });
    if (!corr) return res.status(404).json({ detail: 'Correction not found.' });

    const action = String(req.body.action || '').toUpperCase();
    if (action === 'APPROVE') {
      corr.status = 'APPROVED';
      corr.reviewed_by = req.user._id;
      corr.reviewed_at = new Date();
      await corr.save();

      await AttendanceDay.updateOne(
        { _id: corr.attendance_day },
        {
          $set: {
            status: corr.requested_status,
            paid_units:
              corr.requested_status === 'P'
                ? 1
                : corr.requested_status === 'HD'
                ? 0.5
                : 0,
            approval_status: 'APPROVED',
          },
        }
      );
      return res.json({ detail: 'Regularization approved.', correction: corr });
    }

    corr.status = 'REJECTED';
    corr.reviewed_by = req.user._id;
    corr.reviewed_at = new Date();
    corr.remarks = req.body.remarks || '';
    await corr.save();
    return res.json({ detail: 'Regularization rejected.', correction: corr });
  } catch (err) {
    return next(err);
  }
});

// GET /api/attendance/kiosk/info
router.get('/kiosk/info', requireAuth, async (req, res, next) => {
  try {
    const today = todayIsoDate();
    const filter =
      req.company
        ? { company: req.company._id, onroll_status: 'ACTIVE' }
        : req.user.role === 'SAAS_SUPER_ADMIN' || req.user.is_superuser
        ? { onroll_status: 'ACTIVE' }
        : null;

    if (!filter) {
      return res.json({ today, today_punches: 0, enrolled_count: 0, employees: [] });
    }

    const [employees, todayPunches] = await Promise.all([
      Employee.find(filter)
        .populate('department', 'name')
        .populate('designation', 'name')
        .sort({ employee_code: 1 }),
      AttendanceDay.countDocuments({
        ...(req.company ? { company: req.company._id } : {}),
        work_date: today,
        status: 'P',
      }),
    ]);

    return res.json({
      today,
      today_punches: todayPunches,
      enrolled_count: employees.filter((e) => Boolean(e.face_descriptor)).length,
      employees: employees.map((e) => ({
        id: String(e._id),
        employee_code: e.employee_code,
        full_name: e.getFullName(),
        department: e.department?.name || 'General',
        designation: e.designation?.name || 'Staff',
        photo: e.photograph || null,
        is_enrolled: Boolean(e.face_descriptor),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/attendance/enrolled-faces
router.get('/enrolled-faces', resolveTenant, async (req, res, next) => {
  try {
    const filter = req.company
      ? { company: req.company._id, onroll_status: 'ACTIVE' }
      : { onroll_status: 'ACTIVE' };
    const employees = await Employee.find(filter)
      .populate('department', 'name')
      .populate('designation', 'name');

    return res.json({
      success: true,
      employees: employees.map((emp) => {
        let descriptor = null;
        if (emp.face_descriptor) {
          try {
            descriptor = JSON.parse(emp.face_descriptor);
          } catch {
            descriptor = null;
          }
        }
        return {
          id: String(emp._id),
          code: emp.employee_code,
          name: emp.getFullName(),
          descriptor,
          is_enrolled: Boolean(descriptor),
          department: emp.department?.name || 'General',
          designation: emp.designation?.name || 'Staff',
          photo: emp.photograph || null,
        };
      }),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/face-punch
router.post('/face-punch', resolveTenant, async (req, res, next) => {
  try {
    const empId = req.body.employee_id;
    const empCode = String(req.body.employee_code || '').trim();
    if (!empId && !empCode) {
      return res
        .status(400)
        .json({ success: false, message: 'Employee ID or Code is required' });
    }

    let emp = null;
    if (empId) {
      emp = await Employee.findById(empId)
        .populate('department', 'name')
        .populate('designation', 'name');
    } else if (empCode) {
      const regex = new RegExp(`^${empCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      const query = req.company
        ? { company: req.company._id, employee_code: regex }
        : { employee_code: regex };
      emp = await Employee.findOne(query)
        .populate('department', 'name')
        .populate('designation', 'name');
    }

    if (!emp) {
      return res
        .status(404)
        .json({ success: false, message: 'Employee not found in organization' });
    }

    const today = todayIsoDate();
    const now = new Date();
    let att = await AttendanceDay.findOne({
      company: emp.company,
      employee: emp._id,
      work_date: today,
    });

    let punchType = 'IN';
    if (!att) {
      att = await AttendanceDay.create({
        company: emp.company,
        employee: emp._id,
        work_date: today,
        shift: emp.default_shift || null,
        status: 'P',
        paid_units: 1.0,
        in_time: now,
        remarks: 'Punched via AI Face Recognition (IN)',
      });
    } else if (att.in_time) {
      att.out_time = now;
      att.worked_minutes = Math.max(
        0,
        Math.floor((att.out_time.getTime() - att.in_time.getTime()) / 60000)
      );
      att.status = 'P';
      att.paid_units = 1.0;
      const hrs = Math.floor(att.worked_minutes / 60);
      const mins = att.worked_minutes % 60;
      att.remarks = `Punched via AI Face Recognition (OUT) - Duration: ${hrs}h ${mins}m`;
      await att.save();
      punchType = 'OUT';
    } else {
      att.in_time = now;
      att.status = 'P';
      att.paid_units = 1.0;
      att.remarks = 'Punched via AI Face Recognition (IN)';
      await att.save();
    }

    const displayTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    const message =
      punchType === 'OUT'
        ? `Goodbye, ${emp.getFullName()}! Punch-Out registered at ${displayTime}.`
        : `Welcome, ${emp.getFullName()}! Punch-In registered at ${displayTime}.`;

    return res.json({
      success: true,
      action: punchType,
      employee: {
        id: String(emp._id),
        code: emp.employee_code,
        name: emp.getFullName(),
        department: emp.department?.name || 'General',
        designation: emp.designation?.name || 'Staff',
        photo: emp.photograph || null,
      },
      time: displayTime,
      date: today,
      message,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/face-enroll/:empId
router.post('/face-enroll/:empId', requireAuth, async (req, res, next) => {
  try {
    const emp = await Employee.findById(req.params.empId);
    if (!emp) return res.status(404).json({ success: false, message: 'Employee not found' });

    const { descriptor } = req.body;
    if (!descriptor) {
      return res
        .status(400)
        .json({ success: false, message: 'Face descriptor vector missing' });
    }
    emp.face_descriptor = Array.isArray(descriptor)
      ? JSON.stringify(descriptor)
      : String(descriptor);
    emp.face_enrolled_at = new Date();
    await emp.save();

    return res.json({
      success: true,
      message: `Face Biometric profile enrolled successfully for ${emp.getFullName()} (${emp.employee_code})!`,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
