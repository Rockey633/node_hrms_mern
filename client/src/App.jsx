import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';

import AdminUsersPage from './pages/AdminUsersPage';
import { AttendanceCorrectionsPage, DailyRegisterPage } from './pages/AttendancePage';
import {
  BankAdvicePage,
  CompliancePage,
  DeviceSyncReportPage,
  MusterRollPage,
  PayrollRegisterPage,
  ReportingIndexPage,
} from './pages/ComplianceReportingPage';
import DashboardPage from './pages/DashboardPage';
import DatabaseStatusPage from './pages/DatabaseStatusPage';
import DevicesPage from './pages/DevicesPage';
import {
  EmployeeCreatePage,
  EmployeeDetailPage,
  EmployeeListPage,
} from './pages/EmployeesPage';
import FaceKioskPage from './pages/FaceKioskPage';
import {
  AuditLogPage,
  DocumentsVaultPage,
  SubscriptionsPage,
} from './pages/GovernancePages';
import { ApplyLeavePage, LeaveDashboardPage } from './pages/LeavePage';
import LoginPage from './pages/LoginPage';
import OrganizationPage from './pages/OrganizationPage';
import {
  MyPayslipsPage,
  PayrollDashboardPage,
  PayrollProcessPage,
  PayrollRunDetailPage,
  PayslipPage,
} from './pages/PayrollPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';
import WorkforcePage from './pages/WorkforcePage';

function ShellRoute({ children, allowRoles = null }) {
  return (
    <ProtectedRoute allowRoles={allowRoles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <ShellRoute>
                <DashboardPage />
              </ShellRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ShellRoute>
                <ProfilePage />
              </ShellRoute>
            }
          />
          <Route
            path="/accounts/admin/users"
            element={
              <ShellRoute allowRoles={['SAAS_SUPER_ADMIN', 'COMPANY_ADMIN']}>
                <AdminUsersPage />
              </ShellRoute>
            }
          />
          <Route
            path="/accounts/admin/database-status"
            element={
              <ShellRoute allowRoles={['SAAS_SUPER_ADMIN', 'COMPANY_ADMIN']}>
                <DatabaseStatusPage />
              </ShellRoute>
            }
          />

          <Route
            path="/organization"
            element={
              <ShellRoute>
                <OrganizationPage />
              </ShellRoute>
            }
          />
          <Route
            path="/employees"
            element={
              <ShellRoute>
                <EmployeeListPage />
              </ShellRoute>
            }
          />
          <Route
            path="/employees/create"
            element={
              <ShellRoute allowRoles={['SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'HR_MANAGER']}>
                <EmployeeCreatePage />
              </ShellRoute>
            }
          />
          <Route
            path="/employees/:id"
            element={
              <ShellRoute>
                <EmployeeDetailPage />
              </ShellRoute>
            }
          />
          <Route
            path="/workforce"
            element={
              <ShellRoute>
                <WorkforcePage />
              </ShellRoute>
            }
          />

          <Route
            path="/attendance"
            element={
              <ShellRoute>
                <DailyRegisterPage />
              </ShellRoute>
            }
          />
          <Route
            path="/attendance/corrections"
            element={
              <ShellRoute>
                <AttendanceCorrectionsPage />
              </ShellRoute>
            }
          />
          <Route
            path="/attendance/face-kiosk"
            element={
              <ShellRoute>
                <FaceKioskPage />
              </ShellRoute>
            }
          />
          <Route
            path="/devices"
            element={
              <ShellRoute
                allowRoles={[
                  'SAAS_SUPER_ADMIN',
                  'COMPANY_ADMIN',
                  'HR_MANAGER',
                  'SITE_SUPERVISOR',
                ]}
              >
                <DevicesPage />
              </ShellRoute>
            }
          />

          <Route
            path="/leave"
            element={
              <ShellRoute>
                <LeaveDashboardPage />
              </ShellRoute>
            }
          />
          <Route
            path="/leave/apply"
            element={
              <ShellRoute>
                <ApplyLeavePage />
              </ShellRoute>
            }
          />

          <Route
            path="/payroll"
            element={
              <ShellRoute>
                <PayrollDashboardPage />
              </ShellRoute>
            }
          />
          <Route
            path="/payroll/process"
            element={
              <ShellRoute
                allowRoles={['SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'PAYROLL_MAKER']}
              >
                <PayrollProcessPage />
              </ShellRoute>
            }
          />
          <Route
            path="/payroll/runs/:id"
            element={
              <ShellRoute>
                <PayrollRunDetailPage />
              </ShellRoute>
            }
          />
          <Route
            path="/payroll/my-payslips"
            element={
              <ShellRoute>
                <MyPayslipsPage />
              </ShellRoute>
            }
          />
          <Route
            path="/payroll/payslip/:itemId"
            element={
              <ShellRoute>
                <PayslipPage />
              </ShellRoute>
            }
          />

          <Route
            path="/compliance"
            element={
              <ShellRoute>
                <CompliancePage />
              </ShellRoute>
            }
          />
          <Route
            path="/reporting"
            element={
              <ShellRoute>
                <ReportingIndexPage />
              </ShellRoute>
            }
          />
          <Route
            path="/reporting/muster-roll"
            element={
              <ShellRoute>
                <MusterRollPage />
              </ShellRoute>
            }
          />
          <Route
            path="/reporting/bank-advice"
            element={
              <ShellRoute>
                <BankAdvicePage />
              </ShellRoute>
            }
          />
          <Route
            path="/reporting/payroll-register"
            element={
              <ShellRoute>
                <PayrollRegisterPage />
              </ShellRoute>
            }
          />
          <Route
            path="/reporting/device-sync"
            element={
              <ShellRoute>
                <DeviceSyncReportPage />
              </ShellRoute>
            }
          />

          <Route
            path="/documents"
            element={
              <ShellRoute>
                <DocumentsVaultPage />
              </ShellRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <ShellRoute allowRoles={['SAAS_SUPER_ADMIN', 'COMPANY_ADMIN', 'AUDITOR']}>
                <AuditLogPage />
              </ShellRoute>
            }
          />
          <Route
            path="/subscriptions"
            element={
              <ShellRoute>
                <SubscriptionsPage />
              </ShellRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
