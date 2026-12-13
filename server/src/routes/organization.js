import express from 'express';
import {
  ApprovalWorkflow,
  Branch,
  Department,
  Designation,
  HolidayCalendar,
  ShiftPolicy,
  Site,
} from '../models/Organization.js';
import {
  hrOrAdminRequired,
  nonEmployeeRequired,
  requireAuth,
} from '../middleware/auth.js';

const router = express.Router();

// GET /api/organization
router.get('/', requireAuth, nonEmployeeRequired, async (req, res, next) => {
  try {
    const cid = req.company?._id;
    if (!cid) {
      return res.json({
        branches: [],
        departments: [],
        designations: [],
        sites: [],
        shifts: [],
        holidays: [],
        workflows: [],
      });
    }
    const [branches, departments, designations, sites, shifts, holidays, workflows] =
      await Promise.all([
        Branch.find({ company: cid }).sort({ code: 1 }),
        Department.find({ company: cid }).sort({ code: 1 }),
        Designation.find({ company: cid }).sort({ code: 1 }),
        Site.find({ company: cid }).populate('branch', 'name code').sort({ site_code: 1 }),
        ShiftPolicy.find({ company: cid }).sort({ code: 1 }),
        HolidayCalendar.find({ company: cid }).sort({ holiday_date: 1 }),
        ApprovalWorkflow.find({ company: cid }).sort({ request_type: 1, sequence_order: 1 }),
      ]);

    return res.json({
      branches,
      departments,
      designations,
      sites,
      shifts,
      holidays,
      workflows,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/branches', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const branch = await Branch.create({
      company: req.company._id,
      code: req.body.code,
      name: req.body.name,
      address: req.body.address || '',
      state: req.body.state || '',
      contact_person: req.body.contact_person || '',
    });
    return res.status(201).json(branch);
  } catch (err) {
    return next(err);
  }
});

router.post('/departments', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const dept = await Department.create({
      company: req.company._id,
      code: req.body.code,
      name: req.body.name,
      cost_centre: req.body.cost_centre || '',
    });
    return res.status(201).json(dept);
  } catch (err) {
    return next(err);
  }
});

router.post('/designations', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const des = await Designation.create({
      company: req.company._id,
      code: req.body.code,
      name: req.body.name,
      grade: req.body.grade || '',
      level: req.body.level || '',
      job_category: req.body.job_category || '',
    });
    return res.status(201).json(des);
  } catch (err) {
    return next(err);
  }
});

router.post('/sites', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const site = await Site.create({
      company: req.company._id,
      branch: req.body.branch || null,
      site_code: req.body.site_code,
      name: req.body.name,
      project: req.body.project || '',
      address: req.body.address || '',
      client: req.body.client || '',
      site_in_charge: req.body.site_in_charge || '',
    });
    return res.status(201).json(site);
  } catch (err) {
    return next(err);
  }
});

router.post('/shifts', requireAuth, hrOrAdminRequired, async (req, res, next) => {
  try {
    const shift = await ShiftPolicy.create({
      company: req.company._id,
      code: req.body.code,
      name: req.body.name,
      start_time: req.body.start_time,
      end_time: req.body.end_time,
      grace_minutes: Number(req.body.grace_minutes ?? 15),
      cross_midnight: Boolean(req.body.cross_midnight),
      weekly_off: req.body.weekly_off || 'SUN',
    });
    return res.status(201).json(shift);
  } catch (err) {
    return next(err);
  }
});

export default router;
