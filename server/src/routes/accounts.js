import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Company from '../models/Company.js';
import { Employee } from '../models/Employee.js';
import User, { ROLE_LABELS, USER_ROLES } from '../models/User.js';
import { adminRequired, requireAuth, signTokens } from '../middleware/auth.js';
import { logAudit } from '../utils/audit.js';
import { todayIsoDate } from '../utils/dateUtils.js';
import { saveBase64FaceImage } from '../utils/faceStorage.js';

const router = express.Router();

async function serializeUser(user) {
  const companyDoc = user.company ? await Company.findById(user.company) : null;
  let employee = await Employee.findOne({ user: user._id })
    .populate('department', 'name')
    .populate('designation', 'name')
    .populate('default_shift', 'name');
  if (!employee && user.email && user.company) {
    employee = await Employee.findOne({
      company: user.company,
      email: new RegExp(`^${user.email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .populate('department', 'name')
      .populate('designation', 'name')
      .populate('default_shift', 'name');
  }
  return {
    id: String(user._id),
    username: user.username,
    first_name: user.first_name,
    last_name: user.last_name,
    full_name: user.getFullName(),
    email: user.email,
    phone: user.phone,
    role: user.role,
    role_display: ROLE_LABELS[user.role] || user.role,
    is_superuser: user.is_superuser,
    is_active: user.is_active,
    avatar: user.avatar || null,
    company: companyDoc,
    employee: employee
      ? {
          id: String(employee._id),
          employee_code: employee.employee_code,
          department: employee.department?.name || null,
          designation: employee.designation?.name || null,
          default_shift: employee.default_shift?.name || null,
        }
      : null,
    created_at: user.created_at,
  };
}

// POST /api/accounts/login
router.post('/login', async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (!username || !password) {
      return res.status(401).json({ detail: 'Invalid username or password.' });
    }

    const user = await User.findOne({ username_lower: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        detail: 'Invalid username or password. Please verify your credentials.',
      });
    }

    const ok = await user.checkPassword(password);
    if (!ok) {
      return res.status(401).json({
        detail: 'Invalid username or password. Please verify your credentials.',
      });
    }

    if (!user.is_active) {
      return res.status(403).json({
        pending_approval: true,
        pending_username: user.username,
        detail: `Account '${user.username}' is pending Administrator approval.`,
      });
    }

    await logAudit({
      actor: user,
      action: 'LOGIN',
      entityType: 'User',
      entityId: user._id,
      company: user.company,
      req,
    });

    const tokens = signTokens(user);
    return res.json({
      user: await serializeUser(user),
      tokens,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/accounts/register
router.post('/register', async (req, res, next) => {
  try {
    const company_name = String(req.body.company_name || '').trim();
    const username = String(req.body.username || '').trim();
    const company_code = String(req.body.company_code || '').trim().toUpperCase();
    const first_name = String(req.body.first_name || '').trim();
    const last_name = String(req.body.last_name || '').trim();
    const email = String(req.body.email || '').trim();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const confirm_password = String(req.body.confirm_password || '');
    const role = String(req.body.role || '').trim();

    if (
      !company_name ||
      !username ||
      !company_code ||
      !first_name ||
      !last_name ||
      !email ||
      !phone ||
      !role ||
      !password
    ) {
      return res.status(400).json({
        detail: 'All fields are mandatory. Please complete every required field.',
      });
    }
    if (confirm_password && password !== confirm_password) {
      return res.status(400).json({
        detail: 'Password and Confirm Password do not match.',
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        detail: 'Password must be at least 6 characters long.',
      });
    }
    if (!USER_ROLES.includes(role) || role === 'SAAS_SUPER_ADMIN') {
      return res.status(400).json({ detail: 'Invalid role selected.' });
    }
    if (await User.findOne({ username_lower: username.toLowerCase() })) {
      return res.status(400).json({
        detail: `Username '${username}' is already taken. Please choose another.`,
      });
    }

    const escapedName = company_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let company = await Company.findOne({
      $or: [
        { code: company_code },
        { display_name: new RegExp(`^${escapedName}$`, 'i') },
        { legal_name: new RegExp(`^${escapedName}$`, 'i') },
      ],
    });
    if (!company) {
      let finalCode = company_code.slice(0, 20);
      let suffix = 1;
      while (await Company.findOne({ code: finalCode })) {
        finalCode = `${company_code.slice(0, 16)}${suffix}`;
        suffix += 1;
      }
      company = await Company.create({
        code: finalCode,
        legal_name: company_name,
        display_name: company_name,
        status: 'ACTIVE',
      });
    }

    const { avatarUrl, photoUrl } = saveBase64FaceImage(req.body.face_image_data, username);
    const password_hash = await User.hashPassword(password);

    const newUser = await User.create({
      username,
      first_name,
      last_name,
      email,
      phone,
      password_hash,
      role,
      company: company._id,
      is_active: false, // Pending Admin Approval
      avatar: avatarUrl,
    });

    // Auto-create / link Employee record for touchless face kiosk recognition
    let emp = await Employee.findOne({
      company: company._id,
      email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      user: null,
    });
    if (!emp) {
      let empCode = `EMP-${username.toUpperCase()}`;
      if (await Employee.findOne({ company: company._id, employee_code: empCode })) {
        empCode = `EMP-${String(newUser._id).slice(-6).toUpperCase()}`;
      }
      emp = await Employee.create({
        company: company._id,
        user: newUser._id,
        employee_code: empCode,
        first_name,
        last_name,
        email,
        mobile: phone || '9999999999',
        joining_date: todayIsoDate(),
        onroll_status: 'ACTIVE',
        photograph: photoUrl,
        face_descriptor:
          req.body.face_image_data || req.body.face_descriptor_data
            ? req.body.face_descriptor_data || JSON.stringify(Array(128).fill(0.1))
            : '',
        face_enrolled_at:
          req.body.face_image_data || req.body.face_descriptor_data ? new Date() : null,
      });
    } else {
      emp.user = newUser._id;
      if (photoUrl) emp.photograph = photoUrl;
      if (req.body.face_image_data || req.body.face_descriptor_data) {
        emp.face_descriptor =
          req.body.face_descriptor_data || JSON.stringify(Array(128).fill(0.1));
        emp.face_enrolled_at = new Date();
      }
      await emp.save();
    }

    return res.status(201).json({
      registered_pending: true,
      registered_username: username,
      detail: `Account '${username}' created and waiting for Admin approval.`,
      user: await serializeUser(newUser),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/accounts/token/refresh
router.post('/token/refresh', async (req, res) => {
  try {
    const refreshToken = String(req.body.refresh || '');
    const refreshSecret =
      process.env.JWT_REFRESH_SECRET || 'hram-pro-dev-refresh-secret-2026';
    const decoded = jwt.verify(refreshToken, refreshSecret);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ detail: 'Invalid refresh token.' });
    }
    const user = await User.findById(decoded.sub);
    if (!user || !user.is_active) {
      return res.status(401).json({ detail: 'Account inactive.' });
    }
    return res.json(signTokens(user));
  } catch {
    return res.status(401).json({ detail: 'Invalid or expired refresh token.' });
  }
});

// GET /api/accounts/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    return res.json(await serializeUser(req.user));
  } catch (err) {
    return next(err);
  }
});

// GET /api/accounts/admin/users
router.get('/admin/users', requireAuth, adminRequired, async (req, res, next) => {
  try {
    const filter =
      req.user.role !== 'SAAS_SUPER_ADMIN' && req.company
        ? { company: req.company._id }
        : {};
    const users = await User.find(filter)
      .populate('company', 'code display_name')
      .sort({ is_active: 1, created_at: -1 });

    const serialized = users.map((u) => ({
      id: String(u._id),
      username: u.username,
      full_name: u.getFullName(),
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      role_display: ROLE_LABELS[u.role] || u.role,
      is_active: u.is_active,
      is_superuser: u.is_superuser,
      company: u.company,
      created_at: u.created_at,
    }));

    return res.json({
      users: serialized,
      pending_count: serialized.filter((u) => !u.is_active).length,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/accounts/admin/users
router.post('/admin/users', requireAuth, adminRequired, async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    const first_name = String(req.body.first_name || '').trim();
    const last_name = String(req.body.last_name || '').trim();
    const email = String(req.body.email || '').trim();
    const role = String(req.body.role || 'EMPLOYEE');

    if (!username || !password) {
      return res.status(400).json({ detail: 'Username and password are required.' });
    }
    if (await User.findOne({ username_lower: username.toLowerCase() })) {
      return res.status(400).json({ detail: `Username '${username}' already exists.` });
    }

    let company = req.company;
    if (req.body.company_id && mongoose.isValidObjectId(req.body.company_id)) {
      company = await Company.findById(req.body.company_id);
    }

    const { avatarUrl, photoUrl } = saveBase64FaceImage(req.body.face_image_data, username);
    const password_hash = await User.hashPassword(password);

    const newUser = await User.create({
      username,
      first_name,
      last_name,
      email,
      password_hash,
      role,
      company: company?._id || null,
      is_active: true,
      avatar: avatarUrl,
    });

    let emp = null;
    if (req.body.employee_id && mongoose.isValidObjectId(req.body.employee_id)) {
      emp = await Employee.findById(req.body.employee_id);
      if (emp) emp.user = newUser._id;
    } else if (company) {
      let empCode = `EMP-${username.toUpperCase()}`;
      if (await Employee.findOne({ company: company._id, employee_code: empCode })) {
        empCode = `EMP-${String(newUser._id).slice(-6).toUpperCase()}`;
      }
      emp = new Employee({
        company: company._id,
        user: newUser._id,
        employee_code: empCode,
        first_name: first_name || username,
        last_name,
        email,
        joining_date: todayIsoDate(),
        onroll_status: 'ACTIVE',
      });
    }

    if (emp) {
      if (photoUrl) emp.photograph = photoUrl;
      if (req.body.face_image_data || req.body.face_descriptor_data) {
        emp.face_descriptor =
          req.body.face_descriptor_data || JSON.stringify(Array(128).fill(0.1));
        emp.face_enrolled_at = new Date();
      }
      await emp.save();
    }

    await logAudit({
      actor: req.user,
      action: 'CREATE',
      entityType: 'User',
      entityId: newUser._id,
      company,
      afterData: { username, role },
      req,
    });

    return res.status(201).json({
      detail: `User '${username}' created with role ${ROLE_LABELS[role] || role}.`,
      user: await serializeUser(newUser),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/accounts/admin/users/:userId/toggle-status
router.post(
  '/admin/users/:userId/toggle-status',
  requireAuth,
  adminRequired,
  async (req, res, next) => {
    try {
      const target = await User.findById(req.params.userId);
      if (!target) return res.status(404).json({ detail: 'User not found.' });

      if (
        req.user.role !== 'SAAS_SUPER_ADMIN' &&
        !req.user.is_superuser &&
        req.company &&
        String(target.company) !== String(req.company._id)
      ) {
        return res.status(403).json({
          detail: 'Permission Denied: Cannot modify user from another company.',
        });
      }

      target.is_active = !target.is_active;
      await target.save();

      await logAudit({
        actor: req.user,
        action: 'UPDATE',
        entityType: 'User',
        entityId: target._id,
        company: target.company,
        afterData: { is_active: target.is_active },
        req,
      });

      return res.json({
        detail: target.is_active
          ? `User '${target.username}' has been APPROVED and activated. They can now log in!`
          : `User '${target.username}' has been deactivated.`,
        is_active: target.is_active,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/accounts/admin/database-status
router.get('/admin/database-status', requireAuth, adminRequired, async (_req, res) => {
  const collections = await mongoose.connection.db.listCollections().toArray();
  return res.json({
    engine: 'MongoDB (Mongoose ODM)',
    db_name: mongoose.connection.name,
    host: mongoose.connection.host,
    connected: mongoose.connection.readyState === 1,
    collection_count: collections.length,
    collections: collections.map((c) => c.name),
  });
});

export default router;
