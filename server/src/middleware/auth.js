import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Company from '../models/Company.js';
import User, { ROLE_LABELS } from '../models/User.js';

export function signTokens(user) {
  const jwtSecret = process.env.JWT_SECRET || 'hram-pro-dev-jwt-secret-2026';
  const refreshSecret =
    process.env.JWT_REFRESH_SECRET || 'hram-pro-dev-refresh-secret-2026';

  const access = jwt.sign(
    { sub: String(user._id), username: user.username, role: user.role },
    jwtSecret,
    { expiresIn: '4h' }
  );
  const refresh = jwt.sign(
    { sub: String(user._id), type: 'refresh' },
    refreshSecret,
    { expiresIn: '7d' }
  );
  return { access, refresh };
}

export async function resolveTenant(req, _res, next) {
  try {
    const headerId = req.headers['x-company-id'] || req.query.company_id;
    let company = null;

    if (req.user) {
      const canSwitch =
        req.user.role === 'SAAS_SUPER_ADMIN' || req.user.is_superuser || !req.user.company;
      if (canSwitch && headerId && mongoose.isValidObjectId(headerId)) {
        company = await Company.findById(headerId);
      }
      if (!company && req.user.company) {
        company = await Company.findById(req.user.company);
      }
    } else if (headerId && mongoose.isValidObjectId(headerId)) {
      company = await Company.findById(headerId);
    }

    if (!company) {
      company = await Company.findOne({ status: 'ACTIVE' }).sort({ code: 1 });
    }
    req.company = company;
  } catch {
    req.company = null;
  }
  return next();
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ detail: 'Authentication credentials were not provided.' });
    }
    const token = authHeader.slice(7).trim();
    const jwtSecret = process.env.JWT_SECRET || 'hram-pro-dev-jwt-secret-2026';
    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ detail: 'User not found.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ detail: 'Account is pending approval or inactive.' });
    }
    req.user = user;
    return resolveTenant(req, res, next);
  } catch {
    return res.status(401).json({ detail: 'Invalid or expired token.' });
  }
}

export function roleRequired(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ detail: 'Authentication required.' });
    }
    if (req.user.is_superuser || req.user.role === 'SAAS_SUPER_ADMIN') {
      return next();
    }
    if (allowedRoles.includes(req.user.role)) {
      return next();
    }
    const label = ROLE_LABELS[req.user.role] || req.user.role;
    return res.status(403).json({
      error: 'Permission Denied',
      detail: `Access Denied: Your role '${label}' does not have permission to perform this operation.`,
    });
  };
}

export const adminRequired = roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN');
export const hrOrAdminRequired = roleRequired(
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'HR_MANAGER'
);
export const payrollMakerRequired = roleRequired(
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'PAYROLL_MAKER'
);
export const payrollApproverRequired = roleRequired(
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'PAYROLL_APPROVER'
);
export const supervisorOrAdminRequired = roleRequired(
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'HR_MANAGER',
  'SITE_SUPERVISOR'
);
export const nonEmployeeRequired = roleRequired(
  'SAAS_SUPER_ADMIN',
  'COMPANY_ADMIN',
  'HR_MANAGER',
  'SITE_SUPERVISOR',
  'PAYROLL_MAKER',
  'PAYROLL_APPROVER',
  'AUDITOR'
);
