import express from 'express';
import { Employee } from '../models/Employee.js';
import {
  Contractor,
  ContractorDeployment,
  ManpowerRequirement,
} from '../models/Workforce.js';
import { hrOrAdminRequired, requireAuth, roleRequired } from '../middleware/auth.js';

const router = express.Router();

// GET /api/workforce
router.get(
  '/',
  requireAuth,
  roleRequired('SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER', 'SITE_SUPERVISOR', 'AUDITOR'),
  async (req, res, next) => {
    try {
      if (!req.company) {
        return res.json({
          contractors: [],
          deployments: [],
          requirements: [],
          onroll_count: 0,
          contractor_count: 0,
        });
      }
      const cid = req.company._id;
      const [contractors, deployments, requirements, onrollCount] = await Promise.all([
        Contractor.find({ company: cid }),
        ContractorDeployment.find({ company: cid })
          .populate('contractor', 'company_name contractor_code')
          .populate('site', 'name site_code'),
        ManpowerRequirement.find({ company: cid }).populate('site', 'name site_code'),
        Employee.countDocuments({ company: cid, employee_category: 'ONROLL' }),
      ]);

      const contractorCount = deployments.reduce(
        (sum, d) => sum + (d.deployed_count || 0),
        0
      );

      return res.json({
        contractors,
        deployments,
        requirements: requirements.map((r) => ({
          ...r.toObject(),
          shortage: Math.max(0, r.required_count - r.fulfilled_count),
        })),
        onroll_count: onrollCount,
        contractor_count: contractorCount,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/workforce/contractors
router.post('/contractors', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const contractor = await Contractor.create({
      company: req.company._id,
      contractor_code: req.body.contractor_code,
      company_name: req.body.company_name,
      contact_person: req.body.contact_person,
      phone: req.body.phone,
      email: req.body.email || '',
      pan: req.body.pan || '',
      gst_number: req.body.gst_number || '',
      license_number: req.body.license_number || '',
    });
    return res.status(201).json(contractor);
  } catch (err) {
    return next(err);
  }
});

export default router;
