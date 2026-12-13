import express from 'express';
import {
  AuditLog,
  PrivateDocument,
  SubscriptionPlan,
  TenantSubscription,
} from '../models/Governance.js';
import { requireAuth, roleRequired } from '../middleware/auth.js';

const router = express.Router();

// GET /api/documents
router.get(
  '/documents',
  requireAuth,
  roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'AUDITOR'),
  async (req, res, next) => {
    try {
      const docs = req.company
        ? await PrivateDocument.find({ company: req.company._id })
            .populate('employee', 'employee_code first_name last_name')
            .sort({ uploaded_at: -1 })
        : [];
      return res.json(docs);
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/audit
router.get(
  '/audit',
  requireAuth,
  roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'AUDITOR'),
  async (req, res, next) => {
    try {
      const filter = req.company ? { company: req.company._id } : {};
      const logs = await AuditLog.find(filter).sort({ created_at: -1 }).limit(100);
      return res.json(logs);
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/subscriptions
router.get('/subscriptions', requireAuth, async (req, res, next) => {
  try {
    const [subscription, plans] = await Promise.all([
      req.company
        ? TenantSubscription.findOne({ company: req.company._id }).populate('plan')
        : null,
      SubscriptionPlan.find().sort({ monthly_price: 1 }),
    ]);
    return res.json({ subscription, plans });
  } catch (err) {
    return next(err);
  }
});

export default router;
