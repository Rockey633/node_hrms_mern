import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import Company from '../src/models/Company.js';
import { BiometricDevice } from '../src/models/Device.js';
import { Employee } from '../src/models/Employee.js';
import { LeaveType } from '../src/models/Leave.js';
import { PayrollItem, PayrollRun } from '../src/models/Payroll.js';
import User, { USER_ROLES } from '../src/models/User.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/hram_pro_test';

let server;
let baseUrl;
let company;
let userTokens = {};
let empProfile;
let emp2Profile;
let lockedItem1;
let lockedItem2;

async function req(
  urlPath,
  { method = 'GET', token = null, companyId = null, body = null } = {}
) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (companyId) headers['X-Company-Id'] = String(companyId);
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // keep text
  }
  return { status: res.status, data };
}

describe('HRAM PRO MERN Full System Suite', () => {
  before(async () => {
    await mongoose.connect(TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();

    company = await Company.create({
      code: 'RBAC_CO',
      legal_name: 'RBAC Security Test Ltd',
      display_name: 'RBAC Test',
      status: 'ACTIVE',
    });

    const password_hash = await User.hashPassword('pass123');
    const createdUsers = {};
    for (const r of USER_ROLES) {
      const uname = `test_${r.toLowerCase()}`;
      createdUsers[r] = await User.create({
        username: uname,
        first_name: r,
        last_name: 'User',
        email: `${uname}@example.com`,
        password_hash,
        role: r,
        is_superuser: r === 'SAAS_SUPER_ADMIN',
        is_active: true,
        company: company._id,
      });
    }

    empProfile = await Employee.create({
      company: company._id,
      user: createdUsers.EMPLOYEE._id,
      employee_code: 'EMP_RBAC_01',
      first_name: 'John',
      last_name: 'Employee',
      mobile: '9998887771',
      email: createdUsers.EMPLOYEE.email,
      joining_date: '2025-01-01',
      onroll_status: 'ACTIVE',
      device_employee_code: '7001',
    });

    emp2Profile = await Employee.create({
      company: company._id,
      employee_code: 'EMP_RBAC_02',
      first_name: 'Jane',
      last_name: 'Colleague',
      mobile: '9998887772',
      email: 'jane@example.com',
      joining_date: '2025-01-01',
      onroll_status: 'ACTIVE',
    });

    const run = await PayrollRun.create({
      company: company._id,
      period_start: '2026-01-01',
      period_end: '2026-01-31',
      status: 'LOCKED',
      total_gross: 50000,
      total_deductions: 5000,
      total_net: 45000,
    });
    lockedItem1 = await PayrollItem.create({
      payroll_run: run._id,
      employee: empProfile._id,
      paid_days: 30,
      gross: 30000,
      deductions: 3000,
      net: 27000,
    });
    lockedItem2 = await PayrollItem.create({
      payroll_run: run._id,
      employee: emp2Profile._id,
      paid_days: 30,
      gross: 20000,
      deductions: 2000,
      net: 18000,
    });

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });

    for (const r of USER_ROLES) {
      const loginRes = await req('/api/accounts/login', {
        method: 'POST',
        body: { username: `test_${r.toLowerCase()}`, password: 'pass123' },
      });
      assert.equal(loginRes.status, 200);
      userTokens[r] = loginRes.data.tokens.access;
    }
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('enforces 8-role RBAC, ESS privacy scoping, and Maker-Checker segregation', async () => {
    // Admin can access admin user list; Employee & HR Manager are blocked
    assert.equal(
      (await req('/api/accounts/admin/users', { token: userTokens.COMPANY_ADMIN })).status,
      200
    );
    assert.equal(
      (await req('/api/accounts/admin/users', { token: userTokens.EMPLOYEE })).status,
      403
    );
    assert.equal(
      (await req('/api/accounts/admin/users', { token: userTokens.HR_MANAGER })).status,
      403
    );

    // Employee can only view OWN profile and OWN payslip
    assert.equal(
      (await req(`/api/employees/${empProfile._id}`, { token: userTokens.EMPLOYEE })).status,
      200
    );
    assert.equal(
      (await req(`/api/employees/${emp2Profile._id}`, { token: userTokens.EMPLOYEE })).status,
      403
    );
    assert.equal(
      (await req(`/api/payroll/payslip/${lockedItem1._id}`, { token: userTokens.EMPLOYEE })).status,
      200
    );
    assert.equal(
      (await req(`/api/payroll/payslip/${lockedItem2._id}`, { token: userTokens.EMPLOYEE })).status,
      403
    );

    // Payroll Maker can process payroll, CANNOT approve/lock; Approver CAN approve/lock; Auditor blocked
    const procRes = await req('/api/payroll/process', {
      method: 'POST',
      token: userTokens.PAYROLL_MAKER,
      body: { period_start: '2026-02-01', period_end: '2026-02-28' },
    });
    assert.equal(procRes.status, 201);
    const runId = procRes.data.run._id;

    const makerLock = await req(`/api/payroll/runs/${runId}/action`, {
      method: 'POST',
      token: userTokens.PAYROLL_MAKER,
      body: { action: 'APPROVE_AND_LOCK' },
    });
    assert.equal(makerLock.status, 403);

    const auditorSubmit = await req(`/api/payroll/runs/${runId}/action`, {
      method: 'POST',
      token: userTokens.AUDITOR,
      body: { action: 'SUBMIT_FOR_APPROVAL' },
    });
    assert.equal(auditorSubmit.status, 403);

    const approverLock = await req(`/api/payroll/runs/${runId}/action`, {
      method: 'POST',
      token: userTokens.PAYROLL_APPROVER,
      body: { action: 'APPROVE_AND_LOCK' },
    });
    assert.equal(approverLock.status, 200);
    assert.equal(approverLock.data.run.status, 'LOCKED');
  });

  it('validates dates strictly against malformed/script/emoji input', async () => {
    const badSummary = await req('/api/v1/attendance/summary?date=222222-11-22');
    assert.equal(badSummary.status, 200);
    assert.equal(badSummary.data.is_valid_date, false);

    const scriptPayroll = await req('/api/payroll/process', {
      method: 'POST',
      token: userTokens.PAYROLL_MAKER,
      body: { period_start: '<script>alert(1)</script>', period_end: '2026-03-31' },
    });
    assert.equal(scriptPayroll.status, 400);
  });

  it('supports Biometric Device API v1 ingestion with SHA-256 idempotency', async () => {
    const dev = await BiometricDevice.create({
      company: company._id,
      device_code: 'API_TEST_BIO_01',
      vendor: 'eSSL Security',
      model: 'SilkBio-101TC',
      serial_no: 'SN_API_12345',
      api_key: 'secret-key-12345',
    });

    assert.equal((await req('/api/v1/health')).status, 200);
    assert.equal((await req('/api/v1/devices/health')).status, 200);
    assert.equal(
      (await req('/api/v1/device/punches', { method: 'POST', body: {} })).status,
      400
    );
    assert.equal(
      (
        await req('/api/v1/device/punches', {
          method: 'POST',
          body: { device_code: 'GHOST_99' },
        })
      ).status,
      404
    );
    assert.equal(
      (
        await req('/api/v1/device/punches', {
          method: 'POST',
          body: { device_code: dev.device_code, api_key: 'wrong' },
        })
      ).status,
      401
    );

    const hb = await req('/api/v1/device/heartbeat', {
      method: 'POST',
      body: {
        device_code: dev.device_code,
        api_key: 'secret-key-12345',
        ip_address: '192.168.1.150',
      },
    });
    assert.equal(hb.status, 200);
    assert.equal(hb.data.acknowledged, true);

    const users = await req(
      `/api/v1/device/users?device_code=${dev.device_code}&api_key=secret-key-12345`
    );
    assert.equal(users.status, 200);
    assert.ok(users.data.count >= 1);

    const payload = {
      device_code: dev.device_code,
      api_key: 'secret-key-12345',
      punches: [
        {
          user_id: '7001',
          timestamp: '2026-12-10T09:00:00Z',
          punch_type: 'IN',
          log_id: 'EVT_001',
        },
        {
          user_id: '7001',
          timestamp: '2026-12-10 18:00:00',
          punch_type: 'OUT',
          log_id: 'EVT_002',
        },
      ],
    };
    const ingest1 = await req('/api/v1/device/punches', {
      method: 'POST',
      body: payload,
    });
    assert.equal(ingest1.status, 200);
    assert.equal(ingest1.data.processed, 2);
    assert.equal(ingest1.data.duplicates_skipped, 0);

    const ingest2 = await req('/api/v1/device/punches', {
      method: 'POST',
      body: payload,
    });
    assert.equal(ingest2.status, 200);
    assert.equal(ingest2.data.processed, 0);
    assert.equal(ingest2.data.duplicates_skipped, 2);
  });

  it('supports Touchless Face Kiosk Punch IN/OUT and Face Enrollment', async () => {
    const enroll = await req(`/api/attendance/face-enroll/${empProfile._id}`, {
      method: 'POST',
      token: userTokens.HR_MANAGER,
      body: { descriptor: [0.1, 0.2, 0.3] },
    });
    assert.equal(enroll.status, 200);
    assert.equal(enroll.data.success, true);

    const punchIn = await req('/api/attendance/face-punch', {
      method: 'POST',
      companyId: company._id,
      body: { employee_code: empProfile.employee_code },
    });
    assert.equal(punchIn.status, 200);
    assert.equal(punchIn.data.action, 'IN');

    const punchOut = await req('/api/attendance/face-punch', {
      method: 'POST',
      companyId: company._id,
      body: { employee_code: empProfile.employee_code },
    });
    assert.equal(punchOut.status, 200);
    assert.equal(punchOut.data.action, 'OUT');
  });

  it('enforces self-registration pending approval & admin activation flow', async () => {
    const dummyPngBase64 =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const reg = await req('/api/accounts/register', {
      method: 'POST',
      body: {
        company_name: 'Acme New Test',
        company_code: 'ACME-9999',
        username: 'pending_rohit',
        first_name: 'Rohit',
        last_name: 'Verma',
        email: 'rohit@acme.in',
        phone: '9876543210',
        role: 'EMPLOYEE',
        password: 'Password123',
        confirm_password: 'Password123',
        face_image_data: dummyPngBase64,
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.registered_pending, true);

    const blockedLogin = await req('/api/accounts/login', {
      method: 'POST',
      body: { username: 'pending_rohit', password: 'Password123' },
    });
    assert.equal(blockedLogin.status, 403);
    assert.equal(blockedLogin.data.pending_approval, true);

    // Super Admin approves user
    const approve = await req(
      `/api/accounts/admin/users/${reg.data.user.id}/toggle-status`,
      {
        method: 'POST',
        token: userTokens.SAAS_SUPER_ADMIN,
      }
    );
    assert.equal(approve.status, 200);
    assert.equal(approve.data.is_active, true);

    const okLogin = await req('/api/accounts/login', {
      method: 'POST',
      body: { username: 'pending_rohit', password: 'Password123' },
    });
    assert.equal(okLogin.status, 200);
    assert.ok(okLogin.data.tokens.access);
  });

  it('syncs approved leave directly into attendance days', async () => {
    const lt = await LeaveType.create({
      company: company._id,
      code: 'CL',
      name: 'Casual Leave',
      is_paid: true,
    });
    const apply = await req('/api/leave/apply', {
      method: 'POST',
      token: userTokens.EMPLOYEE,
      body: {
        leave_type_id: String(lt._id),
        from_date: '2026-04-10',
        to_date: '2026-04-11',
        reason: 'Family function',
      },
    });
    assert.equal(apply.status, 201);

    const approve = await req(`/api/leave/${apply.data._id}/action`, {
      method: 'POST',
      token: userTokens.HR_MANAGER,
      body: { action: 'APPROVE' },
    });
    assert.equal(approve.status, 200);
    assert.equal(approve.data.application.status, 'APPROVED');

    const muster = await req('/api/reporting/muster-roll?year=2026&month=4', {
      token: userTokens.HR_MANAGER,
    });
    assert.equal(muster.status, 200);
    const empRow = muster.data.muster_data.find(
      (r) => r.employee.employee_code === 'EMP_RBAC_01'
    );
    assert.equal(empRow.days[9], 'L'); // April 10
    assert.equal(empRow.days[10], 'L'); // April 11
  });
});
