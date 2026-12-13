import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function DashboardPage() {
  const { user, isEmployeeOnly, isHrOrAdmin, isPayrollMaker, reloadSession, addAlert } =
    useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newComp, setNewComp] = useState({
    code: '',
    legal_name: '',
    display_name: '',
    financial_year: '2026-2027',
  });

  useEffect(() => {
    apiRequest('/api/tenants/dashboard')
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/tenants/companies', { method: 'POST', body: newComp });
      addAlert('Company registered successfully!', 'success');
      await reloadSession();
      const refreshed = await apiRequest('/api/tenants/dashboard');
      setData(refreshed);
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (loading) return <div className="card p-4">Loading Dashboard...</div>;

  if (!data || data.needs_setup || !data.company) {
    return (
      <div className="card p-4 shadow-sm" style={{ maxWidth: '620px', margin: '0 auto' }}>
        <h4 className="fw-bold mb-2">Welcome to HRAM PRO!</h4>
        <p className="text-muted small">Register your first tenant organization to begin.</p>
        <form onSubmit={handleCreateCompany}>
          <div className="mb-2">
            <label className="form-label small fw-semibold">Company Code</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="e.g. ACME01"
              value={newComp.code}
              onChange={(e) => setNewComp({ ...newComp, code: e.target.value })}
            />
          </div>
          <div className="mb-2">
            <label className="form-label small fw-semibold">Legal Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={newComp.legal_name}
              onChange={(e) => setNewComp({ ...newComp, legal_name: e.target.value })}
            />
          </div>
          <div className="mb-3">
            <label className="form-label small fw-semibold">Display Name</label>
            <input
              type="text"
              className="form-control"
              value={newComp.display_name}
              onChange={(e) => setNewComp({ ...newComp, display_name: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Create Company
          </button>
        </form>
      </div>
    );
  }

  return (
    <>
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Company Executive Dashboard</h4>
          <p className="text-muted small mb-0">
            Overview for <strong>{data.company.legal_name}</strong> &bull; Date:{' '}
            <strong>{data.today}</strong>
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {isEmployeeOnly ? (
            <>
              <Link to="/leave/apply" className="btn btn-primary btn-sm">
                <i className="bi bi-calendar-plus me-1" /> Apply Leave
              </Link>
              <Link to="/payroll/my-payslips" className="btn btn-outline-success btn-sm">
                <i className="bi bi-file-earmark-pdf me-1" /> My Payslips
              </Link>
            </>
          ) : (
            <>
              {isHrOrAdmin && (
                <Link to="/employees/create" className="btn btn-primary btn-sm">
                  <i className="bi bi-person-plus-fill me-1" /> Add Employee
                </Link>
              )}
              {isPayrollMaker && (
                <Link to="/payroll/process" className="btn btn-outline-success btn-sm">
                  <i className="bi bi-currency-rupee me-1" /> Run Payroll
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {isEmployeeOnly && (
        <div className="card bg-primary text-white border-0 shadow-sm mb-4">
          <div className="card-body p-3 p-sm-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-person-badge fs-4" />
                <h5 className="fw-bold mb-0">
                  Welcome to Employee Self-Service (ESS), {user?.full_name || user?.username}!
                </h5>
              </div>
              <p className="mb-0 text-white-50 small">
                {user?.employee ? (
                  <>
                    Employee Code: <strong>{user.employee.employee_code}</strong> &bull;
                    Designation: <strong>{user.employee.designation || 'Executive'}</strong>{' '}
                    &bull; Shift:{' '}
                    <strong>{user.employee.default_shift || 'General Shift'}</strong>
                  </>
                ) : (
                  'Your profile is active. Ask HR to link your Employee ID for direct biometric punch viewing.'
                )}
              </p>
            </div>
            <div className="d-flex gap-2">
              <Link to="/attendance" className="btn btn-light btn-sm text-primary fw-semibold">
                <i className="bi bi-clock-history me-1" /> My Attendance
              </Link>
              <Link to="/payroll/my-payslips" className="btn btn-outline-light btn-sm">
                <i className="bi bi-cash-stack me-1" /> Payslips
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="row g-2 g-sm-3 mb-4">
        {[
          ['Total Headcount', data.total_headcount, 'primary', 'bi-people-fill', 'Combined workforce'],
          ['Onroll Staff', data.onroll_count, 'info', 'bi-person-badge', 'Direct employees'],
          ['Contractor', data.contractor_count, 'warning', 'bi-person-workspace', 'Site deployed labor'],
          ['Present Today', data.present_today, 'success', 'bi-check-circle-fill', 'Punched in today'],
          ['Absent', data.absent_today, 'danger', 'bi-x-circle-fill', 'No punch recorded'],
          ['On Leave', data.leave_today, 'secondary', 'bi-calendar-minus', 'Approved leave today'],
        ].map(([label, val, color, icon, sub]) => (
          <div key={label} className="col-6 col-md-4 col-xl-2">
            <div className={`card-stat border-start border-4 border-${color}`}>
              <span className="text-muted small fw-semibold text-uppercase">{label}</span>
              <div className="d-flex justify-content-between align-items-center mt-2">
                <h3 className={`fw-bold mb-0 text-${color === 'primary' || color === 'info' || color === 'warning' ? 'dark' : color}`}>
                  {val}
                </h3>
                <span className={`p-2 rounded-circle bg-${color}-subtle text-${color}`}>
                  <i className={`bi ${icon} fs-5`} />
                </span>
              </div>
              <div className="mt-2 text-muted" style={{ fontSize: '0.75rem' }}>
                {sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-7">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-clock-history me-2 text-primary" />
                Attendance Snapshot &amp; Biometric Alerts
              </h6>
              <Link to="/attendance" className="btn btn-sm btn-link text-decoration-none">
                Open Register &rarr;
              </Link>
            </div>
            <div className="card-body">
              <div className="row g-2 mb-3">
                <div className="col-md-4">
                  <div className="p-3 bg-light rounded text-center border">
                    <span className="text-muted small d-block">Missing Punches</span>
                    <span className="fs-4 fw-bold text-warning">
                      {data.missing_punches_today}
                    </span>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="p-3 bg-light rounded text-center border">
                    <span className="text-muted small d-block">Device Sync Status</span>
                    <span className="badge bg-success mt-1">Normal (All OK)</span>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="p-3 bg-light rounded text-center border">
                    <span className="text-muted small d-block">Attendance Cut-Off</span>
                    <span className="fw-semibold text-dark">Day 25 of Month</span>
                  </div>
                </div>
              </div>
              <div className="p-3 bg-body-tertiary rounded border">
                <h6 className="small fw-bold text-uppercase text-secondary mb-2">
                  Punch Ingestion Engine Status
                </h6>
                <p className="small text-muted mb-1">
                  Physical devices feed punches into immutable raw storage with SHA-256
                  idempotency deduplication and shift policy reconciliation.
                </p>
                <div className="d-flex flex-wrap gap-2 mt-2">
                  <span className="badge bg-secondary">UTC Normalized</span>
                  <span className="badge bg-secondary">Cross-Midnight Supported</span>
                  <span className="badge bg-secondary">Grace Period: 15m</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-cash-stack me-2 text-success" />
                Payroll Control Panel
              </h6>
              <Link to="/payroll" className="btn btn-sm btn-link text-decoration-none">
                Details &rarr;
              </Link>
            </div>
            <div className="card-body">
              {data.latest_payroll ? (
                <>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Period:</span>
                    <span className="fw-bold">
                      {data.latest_payroll.period_start} to {data.latest_payroll.period_end}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Status:</span>
                    <span
                      className={`badge ${
                        data.latest_payroll.status === 'LOCKED'
                          ? 'bg-success'
                          : 'bg-warning text-dark'
                      }`}
                    >
                      {data.latest_payroll.status}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Total Gross Pay:</span>
                    <span className="fw-bold">
                      ₹{Number(data.latest_payroll.total_gross).toFixed(2)}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted small">Total Deductions:</span>
                    <span className="text-danger fw-semibold">
                      ₹{Number(data.latest_payroll.total_deductions).toFixed(2)}
                    </span>
                  </div>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark">Net Payable:</span>
                    <h5 className="fw-bold text-success mb-0">
                      ₹{Number(data.latest_payroll.total_net).toFixed(2)}
                    </h5>
                  </div>
                  <div className="d-grid mt-3">
                    <Link
                      to={`/payroll/runs/${data.latest_payroll._id}`}
                      className="btn btn-outline-primary btn-sm"
                    >
                      Review Payroll Sheet
                    </Link>
                  </div>
                </>
              ) : (
                <div className="text-center py-4 text-muted">
                  <i className="bi bi-wallet2 fs-2 text-secondary d-block mb-2" />
                  <p className="small mb-2">No payroll runs generated yet.</p>
                  <Link to="/payroll/process" className="btn btn-primary btn-sm">
                    Process First Payroll
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-list-check me-2 text-primary" />
                Pending Action Queue (Maker-Checker)
              </h6>
            </div>
            <ul className="list-group list-group-flush">
              {(data.pending_leaves || []).length === 0 ? (
                <li className="list-group-item text-muted small p-3 text-center">
                  No pending leave requests.
                </li>
              ) : (
                data.pending_leaves.map((l) => (
                  <li
                    key={l._id}
                    className="list-group-item d-flex justify-content-between align-items-center p-3"
                  >
                    <div>
                      <span className="badge bg-warning text-dark me-2">Leave Request</span>
                      <strong>
                        {l.employee?.first_name} {l.employee?.last_name}
                      </strong>{' '}
                      ({l.leave_type?.code})
                      <div className="text-muted small mt-1">
                        {l.from_date} to {l.to_date} &bull; {l.reason}
                      </div>
                    </div>
                    <Link to="/leave" className="btn btn-sm btn-outline-primary">
                      Review
                    </Link>
                  </li>
                ))
              )}

              {(data.pending_regularizations || []).length === 0 ? (
                <li className="list-group-item text-muted small p-3 text-center">
                  No pending regularization requests.
                </li>
              ) : (
                data.pending_regularizations.map((reg) => (
                  <li
                    key={reg._id}
                    className="list-group-item d-flex justify-content-between align-items-center p-3"
                  >
                    <div>
                      <span className="badge bg-info text-dark me-2">
                        Attendance Regularization
                      </span>
                      <strong>
                        {reg.employee?.first_name} {reg.employee?.last_name}
                      </strong>{' '}
                      ({reg.attendance_day?.work_date})
                    </div>
                    <Link to="/attendance/corrections" className="btn btn-sm btn-outline-primary">
                      Review
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-hdd-network me-2 text-info" />
                Biometric Device Network &amp; Health
              </h6>
              <Link to="/devices" className="btn btn-sm btn-link text-decoration-none">
                Manage Devices
              </Link>
            </div>
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3 p-3 bg-light rounded border">
                <div>
                  <span className="text-muted small d-block">Connected Devices</span>
                  <span className="fs-5 fw-bold text-dark">
                    {data.online_devices_count} / {data.total_devices_count} Active
                  </span>
                </div>
                <span className="badge bg-success fs-6">
                  <i className="bi bi-broadcast me-1" /> Live Ingestion
                </span>
              </div>

              {(data.unmapped_punches || []).length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead>
                      <tr>
                        <th>Device</th>
                        <th>User Code</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.unmapped_punches.map((p) => (
                        <tr key={p._id}>
                          <td>{p.device?.device_code}</td>
                          <td>
                            <span className="badge bg-danger">{p.device_user_code}</span>
                          </td>
                          <td>{new Date(p.punch_at_utc).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-3 bg-success-subtle text-success rounded text-center small">
                  <i className="bi bi-shield-check fs-5 d-block mb-1" />
                  All device punches successfully mapped to valid employees. Zero exceptions in
                  queue!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
