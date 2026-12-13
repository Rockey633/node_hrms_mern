import express from 'express';
import { ComplianceFiling, StatutoryRule } from '../models/Governance.js';
import { PayrollItem, PayrollRun } from '../models/Payroll.js';
import { requireAuth, roleRequired } from '../middleware/auth.js';

const router = express.Router();

// GET /api/compliance
router.get(
  '/',
  requireAuth,
  roleRequired(
    'SAAS_SUPER_ADMIN',
    'COMPANY_ADMIN',
    'HR_MANAGER',
    'PAYROLL_APPROVER',
    'AUDITOR'
  ),
  async (req, res, next) => {
    try {
      if (!req.company) {
        return res.json({
          rules: [],
          filings: [],
          latest_run: null,
          pf_total: 0,
          esi_total: 0,
          pt_total: 0,
        });
      }

      const [rules, filings, latestRun] = await Promise.all([
        StatutoryRule.find({ company: req.company._id }),
        ComplianceFiling.find({ company: req.company._id }),
        PayrollRun.findOne({ company: req.company._id }).sort({ period_start: -1 }),
      ]);

      let pfTotal = 0;
      let ptTotal = 0;
      let esiTotal = 0;

      if (latestRun) {
        const items = await PayrollItem.find({ payroll_run: latestRun._id });
        for (const it of items) {
          for (const line of it.lines || []) {
            if (line.component_code === 'PF') pfTotal += Number(line.amount || 0);
            if (line.component_code === 'PT') ptTotal += Number(line.amount || 0);
            if (line.component_code === 'ESI') esiTotal += Number(line.amount || 0);
          }
        }
      }

      return res.json({
        rules,
        filings,
        latest_run: latestRun,
        pf_total: pfTotal,
        esi_total: esiTotal,
        pt_total: ptTotal,
      });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
