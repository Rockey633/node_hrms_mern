# HRAM PROFESSIONAL — Node.js + MERN Stack

Full-stack **MongoDB + Express + React + Node.js (MERN)** conversion of the **HRAM Professional** Enterprise HR, Biometric Attendance, AI Face Recognition Kiosk, Payroll & Statutory Compliance platform.

## Implemented Modules
1. **Multi-Tenancy & Company Switcher**: Switch between active companies (`ACME01`, `APEX01`, or newly created tenants) via header selector.
2. **8-Role RBAC & Approval Workflow**:
   - `SAAS_SUPER_ADMIN`, `COMPANY_ADMIN`, `HR_MANAGER`, `SITE_SUPERVISOR`, `PAYROLL_MAKER`, `PAYROLL_APPROVER`, `EMPLOYEE` (ESS), `AUDITOR` (Read-Only).
   - Public registration creates pending (`is_active: false`) accounts with auto-generated Company Code, optional Face Biometric Enrollment, and Employee profile linking until approved by an Administrator.
3. **Organization Masters**: Branches, Departments, Designations, Sites, Shift Policies (including cross-midnight & grace minutes), Holiday Calendar, Approval Workflows.
4. **Onroll Employee Master**: 8-section employee profile, masked Bank Account & PAN display, Employee Self-Service (ESS) privacy scoping.
5. **Contractor & Project Site Workforce**: Contractor agencies, site deployments, daily billable rates, manpower requirements & shortage tracking.
6. **Attendance & Touchless AI Face Kiosk**:
   - Daily Attendance Register (`P / A / HD / L / WO / H / OD / CO / MIS`) with strict `YYYY-MM-DD` date validation (4-digit year 1900–2099, blocks scripts/emojis/letters).
   - Attendance Regularization requests & HR/Admin approvals.
   - Touchless AI Face Recognition Kiosk (`/attendance/face-kiosk`) with live camera HUD, quick Employee Code punch, simulated punch, auto Punch-IN/Punch-OUT toggle, and Face Enrollment.
7. **Biometric Device Integration & Live REST API v1 (`/api/v1/...`)**:
   - `POST /api/v1/device/punches` (device key auth, SHA-256 idempotency deduplication, auto attendance reconciliation & shift thresholds)
   - `GET /api/v1/devices/health`, `POST /api/v1/device/heartbeat`, `GET /api/v1/device/users`
   - `GET /api/v1/health`, `GET /api/v1/attendance/summary`, `GET /api/v1/employees`, `GET /api/v1/organization/structure`
8. **Leave Management**: Leave Types, Leave Balances, Leave Applications, HR/Admin Approve/Reject synced directly into `AttendanceDay`.
9. **Payroll Engine & Maker-Checker**: 10-step payroll calculation (`BASIC`, `HRA`, `SPL_ALLW`, `PF 12% capped 15k`, `PT 200`), strict Maker-Checker segregation (`Maker` submits, `Approver` locks, explicit audit reason to reopen), printable Payslips & ESS My Payslips.
10. **Statutory Compliance, Reporting & Exports**: Statutory Rules & Filings, Monthly Muster Roll (1–31 grid + CSV), Bank Advice (masked accounts + CSV), Payroll Register, Device Sync Logs.
11. **Private Document Vault, Forensic Audit Logs & SaaS Subscriptions**.

## Quick Start
```bash
# 1. Install dependencies
npm install
npm --prefix server install
npm --prefix client install

# 2. Seed sample companies, employees, devices, payroll & admin user
npm run seed

# 3. Run development servers (API on :5001, React on :5174)
npm run dev
```
- **Default Super Admin Login**: `admin` / `admin123`
- **Production single-server mode**: `npm run build && npm start`
- **Automated Test Suite**: `npm test`
