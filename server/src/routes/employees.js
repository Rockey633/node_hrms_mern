import express from 'express';
import { Employee, EmployeeDocument, EmploymentHistory } from '../models/Employee.js';
import {
  hrOrAdminRequired,
  nonEmployeeRequired,
  requireAuth,
} from '../middleware/auth.js';

const router = express.Router();

function serializeEmployee(emp) {
  return {
    id: String(emp._id),
    employee_code: emp.employee_code,
    first_name: emp.first_name,
    middle_name: emp.middle_name || '',
    last_name: emp.last_name || '',
    full_name: emp.getFullName(),
    date_of_birth: emp.date_of_birth || '',
    gender: emp.gender,
    photograph: emp.photograph || '',
    mobile: emp.mobile,
    email: emp.email || '',
    current_address: emp.current_address || '',
    permanent_address: emp.permanent_address || '',
    branch: emp.branch || null,
    department: emp.department || null,
    designation: emp.designation || null,
    site: emp.site || null,
    default_shift: emp.default_shift || null,
    employee_category: emp.employee_category,
    joining_date: emp.joining_date,
    onroll_status: emp.onroll_status,
    bank_name: emp.bank_name || '',
    masked_bank: emp.getMaskedBank(),
    ifsc_code: emp.ifsc_code || '',
    masked_pan: emp.getMaskedPan(),
    uan_number: emp.uan_number || '',
    esic_ip_number: emp.esic_ip_number || '',
    device_employee_code: emp.device_employee_code || '',
    is_face_enrolled: Boolean(emp.face_descriptor),
    face_enrolled_at: emp.face_enrolled_at,
  };
}

// GET /api/employees
router.get('/', requireAuth, nonEmployeeRequired, async (req, res, next) => {
  try {
    if (!req.company) return res.json({ employees: [], total_count: 0, active_count: 0 });
    const filter = { company: req.company._id };
    if (req.query.department) filter.department = req.query.department;
    if (req.query.status) filter.onroll_status = req.query.status;
    if (req.query.category) filter.employee_category = req.query.category;
    if (req.query.unlinked === 'true') filter.user = null;
    if (req.query.q) {
      const regex = new RegExp(
        String(req.query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [{ employee_code: regex }, { first_name: regex }, { last_name: regex }];
    }

    const employees = await Employee.find(filter)
      .populate('department', 'name code')
      .populate('designation', 'name grade')
      .populate('branch', 'name code')
      .populate('site', 'name site_code')
      .populate('default_shift', 'name')
      .sort({ employee_code: 1 });

    return res.json({
      employees: employees.map(serializeEmployee),
      total_count: employees.length,
      active_count: employees.filter((e) => e.onroll_status === 'ACTIVE').length,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/employees
router.post('/', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const code = String(req.body.employee_code || '').trim();
    if (!code || !req.body.first_name || !req.body.joining_date) {
      return res.status(400).json({
        detail: 'Employee code, first name, and joining date are required.',
      });
    }
    if (await Employee.findOne({ company: req.company._id, employee_code: code })) {
      return res.status(400).json({
        detail: `Employee Code '${code}' already exists for this company.`,
      });
    }

    const emp = await Employee.create({
      company: req.company._id,
      employee_code: code,
      first_name: req.body.first_name,
      middle_name: req.body.middle_name || '',
      last_name: req.body.last_name || '',
      date_of_birth: req.body.date_of_birth || '',
      gender: req.body.gender || 'M',
      mobile: req.body.mobile || '9999999999',
      email: req.body.email || '',
      current_address: req.body.current_address || '',
      permanent_address: req.body.permanent_address || '',
      branch: req.body.branch || null,
      department: req.body.department || null,
      designation: req.body.designation || null,
      site: req.body.site || null,
      default_shift: req.body.default_shift || null,
      employee_category: req.body.employee_category || 'ONROLL',
      joining_date: req.body.joining_date,
      onroll_status: req.body.onroll_status || 'ACTIVE',
      bank_name: req.body.bank_name || '',
      account_number: req.body.account_number || '',
      ifsc_code: req.body.ifsc_code || '',
      pan_number: req.body.pan_number || '',
      uan_number: req.body.uan_number || '',
      esic_ip_number: req.body.esic_ip_number || '',
      device_employee_code: req.body.device_employee_code || code,
    });

    return res.status(201).json(serializeEmployee(emp));
  } catch (err) {
    return next(err);
  }
});

// GET /api/employees/:id
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const emp = await Employee.findOne({
      _id: req.params.id,
      company: req.company._id,
    })
      .populate('department', 'name code')
      .populate('designation', 'name grade')
      .populate('branch', 'name code')
      .populate('site', 'name site_code')
      .populate('default_shift', 'name start_time end_time');

    if (!emp) return res.status(404).json({ detail: 'Employee not found.' });

    // ESS privacy scoping: regular Employee can only view their OWN record
    if (req.user.role === 'EMPLOYEE' && !req.user.is_superuser) {
      const own = await Employee.findOne({
        company: req.company._id,
        $or: [
          { user: req.user._id },
          ...(req.user.email ? [{ email: req.user.email }] : []),
        ],
      });
      if (!own || String(own._id) !== String(emp._id)) {
        return res.status(403).json({
          detail: 'Access Denied: You are only permitted to view your own employee details.',
        });
      }
    }

    const [documents, history] = await Promise.all([
      EmployeeDocument.find({ employee: emp._id }),
      EmploymentHistory.find({ employee: emp._id }).sort({ effective_date: -1 }),
    ]);

    return res.json({
      employee: serializeEmployee(emp),
      documents,
      history,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
