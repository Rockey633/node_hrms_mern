import express from 'express';
import mongoose from 'mongoose';
import { AttendanceDay } from '../models/Attendance.js';
import Company from '../models/Company.js';
import {
  BiometricDevice,
  BiometricPunch,
  BiometricUserMap,
  DeviceSyncLog,
} from '../models/Device.js';
import { Employee } from '../models/Employee.js';
import {
  Branch,
  Department,
  Designation,
  ShiftPolicy,
} from '../models/Organization.js';
import {
  adminRequired,
  requireAuth,
  resolveTenant,
  supervisorOrAdminRequired,
} from '../middleware/auth.js';
import { parseAndValidateDate } from '../utils/dateUtils.js';

export const devicesRouter = express.Router();
export const apiV1Router = express.Router();

// =========================================================================
// Authenticated UI Device Management Routes (/api/devices)
// =========================================================================

devicesRouter.get('/', requireAuth, supervisorOrAdminRequired, async (req, res, next) => {
  try {
    if (!req.company) {
      return res.json({ devices: [], recent_punches: [], exceptions: [], sync_logs: [] });
    }
    const cid = req.company._id;
    const devices = await BiometricDevice.find({ company: cid }).populate('site', 'name');
    const devIds = devices.map((d) => d._id);

    const [recentPunches, exceptions, syncLogs] = await Promise.all([
      BiometricPunch.find({ company: cid })
        .populate('device', 'device_code')
        .populate('employee', 'employee_code first_name last_name')
        .sort({ punch_at_utc: -1 })
        .limit(30),
      BiometricPunch.find({
        company: cid,
        processing_status: { $in: ['UNMAPPED', 'ERROR'] },
      })
        .populate('device', 'device_code')
        .sort({ punch_at_utc: -1 })
        .limit(20),
      DeviceSyncLog.find({ device: { $in: devIds } })
        .populate('device', 'device_code')
        .sort({ sync_time: -1 })
        .limit(15),
    ]);

    return res.json({
      devices,
      recent_punches: recentPunches,
      exceptions,
      sync_logs: syncLogs,
    });
  } catch (err) {
    return next(err);
  }
});

devicesRouter.post('/', requireAuth, adminRequired, async (req, res, next) => {
  try {
    const dev = await BiometricDevice.create({
      company: req.company._id,
      device_code: req.body.device_code,
      vendor: req.body.vendor || 'eSSL / ZKTeco',
      model: req.body.model || 'BioPro 5000',
      serial_no: req.body.serial_no,
      connection_type: req.body.connection_type || 'HTTP_PUSH',
      site: req.body.site || null,
    });
    return res.status(201).json(dev);
  } catch (err) {
    return next(err);
  }
});

// =========================================================================
// Live Hardware Ingestion & Integration API v1 (/api/v1/...)
// =========================================================================

function parsePunchDatetime(tsStr) {
  if (!tsStr) return null;
  const clean = String(tsStr).trim();
  const iso = new Date(clean);
  if (!Number.isNaN(iso.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return iso;
  }
  // Support DD/MM/YYYY HH:MM(:SS) or YYYY/MM/DD HH:MM(:SS)
  const dmy = /^(\d{2})[/-](\d{2})[/-](\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(clean);
  if (dmy) {
    const d = new Date(
      Date.UTC(
        Number(dmy[3]),
        Number(dmy[2]) - 1,
        Number(dmy[1]),
        Number(dmy[4]),
        Number(dmy[5]),
        Number(dmy[6] || 0)
      )
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const ymd = /^(\d{4})[/-](\d{2})[/-](\d{2})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(clean);
  if (ymd) {
    const d = new Date(
      Date.UTC(
        Number(ymd[1]),
        Number(ymd[2]) - 1,
        Number(ymd[3]),
        Number(ymd[4]),
        Number(ymd[5]),
        Number(ymd[6] || 0)
      )
    );
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

// POST /api/v1/device/punches
apiV1Router.post('/device/punches', async (req, res, next) => {
  try {
    const apiKey = req.headers['x-device-key'] || req.body.api_key;
    const deviceCode = req.body.device_code;
    if (!deviceCode) {
      return res.status(400).json({
        status: 'error',
        error: 'Missing required parameter: device_code',
      });
    }

    const device = await BiometricDevice.findOne({ device_code: deviceCode });
    if (!device) {
      return res.status(404).json({
        status: 'error',
        error: `Biometric terminal code "${deviceCode}" is not registered in the system`,
      });
    }
    if (device.api_key !== apiKey) {
      return res.status(401).json({
        status: 'error',
        error: 'Unauthorized: Invalid api_key for this biometric terminal',
      });
    }

    let punchesData = req.body.punches ?? [];
    if (!Array.isArray(punchesData)) {
      if (punchesData && typeof punchesData === 'object') {
        punchesData = [punchesData];
      } else {
        return res.status(400).json({
          status: 'error',
          error: "'punches' payload must be a JSON array of punch records",
        });
      }
    }

    let processedCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;

    for (const item of punchesData) {
      if (!item || typeof item !== 'object') {
        failedCount += 1;
        continue;
      }

      const userCode = String(item.device_user_code || item.user_id || '').trim();
      const tsStr = String(item.punch_time || item.timestamp || '').trim();
      const eventId = String(item.source_event_id || item.log_id || '').trim();
      let punchType = String(item.punch_type || 'CHECK').trim().toUpperCase();
      if (!['IN', 'OUT', 'CHECK'].includes(punchType)) punchType = 'CHECK';

      if (!userCode || !tsStr) {
        failedCount += 1;
        continue;
      }

      const punchTime = parsePunchDatetime(tsStr);
      if (!punchTime) {
        failedCount += 1;
        continue;
      }

      const pHash = BiometricPunch.generateHash(
        device.device_code,
        userCode,
        tsStr,
        eventId
      );
      if (await BiometricPunch.findOne({ payload_hash: pHash })) {
        duplicateCount += 1;
        continue;
      }

      const userMap = await BiometricUserMap.findOne({
        device: device._id,
        device_user_code: userCode,
        is_active: true,
      });
      const employee = userMap
        ? await Employee.findById(userMap.employee)
        : await Employee.findOne({
            company: device.company,
            device_employee_code: userCode,
          });

      const procStatus = employee ? 'PROCESSED' : 'UNMAPPED';
      const errMsg = employee
        ? ''
        : `User code ${userCode} not mapped to any active employee master.`;

      await BiometricPunch.create({
        company: device.company,
        device: device._id,
        device_user_code: userCode,
        employee: employee ? employee._id : null,
        punch_at_utc: punchTime,
        punch_type: punchType,
        source_event_id: eventId,
        payload_hash: pHash,
        raw_payload: JSON.stringify(item),
        processing_status: procStatus,
        error_message: errMsg,
      });

      if (employee) {
        const workDate = punchTime.toISOString().slice(0, 10);
        let attDay = await AttendanceDay.findOne({
          company: device.company,
          employee: employee._id,
          work_date: workDate,
        });
        if (!attDay) {
          attDay = await AttendanceDay.create({
            company: device.company,
            employee: employee._id,
            work_date: workDate,
            shift: employee.default_shift || null,
            status: 'P',
            paid_units: 1.0,
          });
        }
        if (!attDay.in_time || punchTime < attDay.in_time) {
          attDay.in_time = punchTime;
        }
        if (!attDay.out_time || punchTime > attDay.out_time) {
          attDay.out_time = punchTime;
        }
        if (attDay.in_time && attDay.out_time && attDay.out_time > attDay.in_time) {
          attDay.worked_minutes = Math.floor(
            (attDay.out_time.getTime() - attDay.in_time.getTime()) / 60000
          );
          if (employee.default_shift) {
            if (attDay.worked_minutes >= 480) {
              attDay.status = 'P';
              attDay.paid_units = 1.0;
            } else if (attDay.worked_minutes >= 240) {
              attDay.status = 'HD';
              attDay.paid_units = 0.5;
            } else {
              attDay.status = 'MIS';
              attDay.paid_units = 0.0;
            }
          }
        }
        await attDay.save();
      }

      processedCount += 1;
    }

    device.last_sync_at = new Date();
    device.status = 'ACTIVE';
    await device.save();

    await DeviceSyncLog.create({
      device: device._id,
      received_count: punchesData.length,
      duplicate_count: duplicateCount,
      failed_count: failedCount,
      status: failedCount === 0 ? 'SUCCESS' : 'PARTIAL',
      log_details: `Processed: ${processedCount}, Duplicates: ${duplicateCount}, Failed: ${failedCount}`,
    });

    return res.json({
      status: 'success',
      device_code: device.device_code,
      received: punchesData.length,
      processed: processedCount,
      duplicates_skipped: duplicateCount,
      failed: failedCount,
      server_time: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/devices/health
apiV1Router.get('/devices/health', async (_req, res, next) => {
  try {
    const devices = await BiometricDevice.find()
      .populate('company', 'display_name')
      .populate('site', 'name');
    const data = devices.map((d) => ({
      device_code: d.device_code,
      company: d.company?.display_name || null,
      site: d.site?.name || null,
      vendor: d.vendor,
      model: d.model,
      status: d.status,
      ip_address: d.ip_address,
      port: d.port,
      last_sync_at: d.last_sync_at ? d.last_sync_at.toISOString() : null,
      connection_type: d.connection_type,
    }));
    return res.json({
      status: 'success',
      count: data.length,
      devices: data,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/v1/device/heartbeat
apiV1Router.post('/device/heartbeat', async (req, res, next) => {
  try {
    const apiKey = req.headers['x-device-key'] || req.body.api_key;
    const deviceCode = req.body.device_code;
    if (!deviceCode) {
      return res.status(400).json({ status: 'error', error: 'Missing device_code' });
    }
    const device = await BiometricDevice.findOne({
      device_code: deviceCode,
      api_key: apiKey,
    });
    if (!device) {
      return res
        .status(401)
        .json({ status: 'error', error: 'Unauthorized device terminal' });
    }
    device.last_sync_at = new Date();
    device.status = 'ACTIVE';
    if (req.body.ip_address) device.ip_address = req.body.ip_address;
    await device.save();

    return res.json({
      status: 'success',
      acknowledged: true,
      device_code: device.device_code,
      server_time: new Date().toISOString(),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/device/users
apiV1Router.get('/device/users', async (req, res, next) => {
  try {
    const apiKey = req.headers['x-device-key'] || req.query.api_key;
    const deviceCode = req.query.device_code;
    if (!deviceCode) {
      return res
        .status(400)
        .json({ status: 'error', error: 'Missing device_code parameter' });
    }
    const device = await BiometricDevice.findOne({
      device_code: deviceCode,
      api_key: apiKey,
    });
    if (!device) {
      return res
        .status(401)
        .json({ status: 'error', error: 'Unauthorized device terminal' });
    }
    const employees = await Employee.find({
      company: device.company,
      onroll_status: 'ACTIVE',
    });
    const users = employees.map((e) => ({
      employee_id: String(e._id),
      employee_code: e.employee_code,
      full_name: e.getFullName(),
      badge_user_code: e.device_employee_code || e.employee_code,
    }));
    return res.json({
      status: 'success',
      device_code: device.device_code,
      count: users.length,
      users,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/health
apiV1Router.get('/health', async (_req, res) => {
  const dbOk = mongoose.connection.readyState === 1;
  const [companiesCount, devicesCount] = dbOk
    ? await Promise.all([Company.countDocuments(), BiometricDevice.countDocuments()])
    : [0, 0];
  return res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'healthy' : 'degraded',
    api_version: 'v1.0.0',
    database: {
      status: dbOk ? 'connected' : 'disconnected',
      engine: 'MongoDB (Mongoose ODM)',
      error: null,
    },
    metrics: {
      active_companies: companiesCount,
      registered_devices: devicesCount,
    },
    server_time: new Date().toISOString(),
  });
});

// GET /api/v1/attendance/summary
apiV1Router.get('/attendance/summary', resolveTenant, async (req, res, next) => {
  try {
    const { dateStr, isValid } = parseAndValidateDate(req.query.date);
    const company = req.company || (await Company.findOne());
    const totalActive = company
      ? await Employee.countDocuments({ company: company._id, onroll_status: 'ACTIVE' })
      : 0;
    const records = company
      ? await AttendanceDay.find({ company: company._id, work_date: dateStr })
      : [];

    return res.json({
      status: 'success',
      company: company ? company.display_name : null,
      date: dateStr,
      is_valid_date: isValid,
      summary: {
        total_onroll_active: totalActive,
        present: records.filter((r) => r.status === 'P').length,
        absent: records.filter((r) => r.status === 'A').length,
        half_day: records.filter((r) => r.status === 'HD').length,
        leave: records.filter((r) => r.status === 'L').length,
        missing_punch: records.filter((r) => r.status === 'MIS').length,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/employees
apiV1Router.get('/employees', resolveTenant, async (req, res, next) => {
  try {
    const company = req.company || (await Company.findOne());
    if (!company) return res.json({ status: 'success', count: 0, employees: [] });
    const filter = { company: company._id };
    const q = String(req.query.q || '').trim();
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ first_name: regex }, { last_name: regex }, { employee_code: regex }];
    }
    if (req.query.department && mongoose.isValidObjectId(req.query.department)) {
      filter.department = req.query.department;
    }
    if (['ONROLL', 'CONTRACTOR'].includes(req.query.category)) {
      filter.employee_category = req.query.category;
    }

    const list = await Employee.find(filter)
      .populate('department', 'name')
      .populate('designation', 'name')
      .populate('branch', 'name')
      .limit(100);

    return res.json({
      status: 'success',
      count: list.length,
      employees: list.map((e) => ({
        id: String(e._id),
        employee_code: e.employee_code,
        first_name: e.first_name,
        last_name: e.last_name,
        full_name: e.getFullName(),
        department: e.department?.name || null,
        designation: e.designation?.name || null,
        branch: e.branch?.name || null,
        category: e.employee_category,
        status: e.onroll_status,
        device_badge_code: e.device_employee_code,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/v1/organization/structure
apiV1Router.get('/organization/structure', resolveTenant, async (req, res, next) => {
  try {
    const company = req.company || (await Company.findOne());
    if (!company) {
      return res.json({
        status: 'success',
        company: null,
        branches: [],
        departments: [],
        designations: [],
        shifts: [],
      });
    }
    const [branches, departments, designations, shifts] = await Promise.all([
      Branch.find({ company: company._id }).select('code name state'),
      Department.find({ company: company._id }).select('code name'),
      Designation.find({ company: company._id }).select('code name'),
      ShiftPolicy.find({ company: company._id }).select(
        'code name start_time end_time grace_minutes break_duration_minutes'
      ),
    ]);
    return res.json({
      status: 'success',
      company: company.display_name,
      branches,
      departments,
      designations,
      shifts,
    });
  } catch (err) {
    return next(err);
  }
});
