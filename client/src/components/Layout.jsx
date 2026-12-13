import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    user,
    companies,
    activeCompany,
    alerts,
    dismissAlert,
    isSuper,
    isAdmin,
    isHrOrAdmin,
    isSupervisorOrAdmin,
    isPayrollMaker,
    isPayrollApprover,
    isAuditor,
    isEmployeeOnly,
    logout,
    switchCompany,
  } = useAuth();
  const navigate = useNavigate();

  const closeMobile = () => setMobileOpen(false);
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleToggleSidebar = () => {
    if (window.innerWidth < 992) {
      setMobileOpen((v) => !v);
    } else {
      document.body.classList.toggle('sidebar-collapsed');
    }
  };

  return (
    <>
      <div
        className={`sidebar-backdrop${mobileOpen ? ' show' : ''}`}
        onClick={closeMobile}
      />

      <div className="d-flex">
        <div id="sidebar-wrapper" className={mobileOpen ? 'show' : ''}>
          <div className="sidebar-brand">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-shield-check text-primary fs-4" />
              <div>
                <span className="d-block lh-1 text-white fw-bold">HRAM PRO</span>
                <small
                  className="text-secondary"
                  style={{ fontSize: '0.68rem', fontWeight: 'normal' }}
                >
                  ENTERPRISE HR &amp; PAYROLL
                </small>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm text-secondary d-lg-none p-1"
              onClick={closeMobile}
              aria-label="Close sidebar"
            >
              <i className="bi bi-x-lg fs-5" />
            </button>
          </div>

          <ul className="sidebar-nav">
            {isEmployeeOnly ? (
              <>
                <li className="nav-category">My Workspace (ESS)</li>
                <li>
                  <NavLink to="/" end onClick={closeMobile}>
                    <i className="bi bi-speedometer2" /> My Dashboard
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/attendance" onClick={closeMobile}>
                    <i className="bi bi-clock-history" /> My Attendance
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/attendance/face-kiosk" onClick={closeMobile}>
                    <i className="bi bi-person-bounding-box text-success" /> Face Attendance
                    Kiosk
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/leave" onClick={closeMobile}>
                    <i className="bi bi-calendar-check" /> My Leave &amp; Apply
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/payroll/my-payslips" onClick={closeMobile}>
                    <i className="bi bi-file-earmark-text" /> My Payslips
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/profile" onClick={closeMobile}>
                    <i className="bi bi-person-circle" /> My Profile
                  </NavLink>
                </li>
              </>
            ) : (
              <>
                <li className="nav-category">Core</li>
                <li>
                  <NavLink to="/" end onClick={closeMobile}>
                    <i className="bi bi-speedometer2" /> Dashboard
                  </NavLink>
                </li>

                <li className="nav-category">Organization &amp; People</li>
                <li>
                  <NavLink to="/organization" onClick={closeMobile}>
                    <i className="bi bi-diagram-3" /> Org Masters &amp; Shifts
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/employees" onClick={closeMobile}>
                    <i className="bi bi-people" /> Employees (Onroll)
                  </NavLink>
                </li>
                {(isSupervisorOrAdmin || isAuditor) && (
                  <li>
                    <NavLink to="/workforce" onClick={closeMobile}>
                      <i className="bi bi-person-workspace" /> Contractors &amp; Sites
                    </NavLink>
                  </li>
                )}

                <li className="nav-category">Time &amp; Biometric</li>
                <li>
                  <NavLink to="/attendance" end onClick={closeMobile}>
                    <i className="bi bi-calendar-check" /> Daily Attendance
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/attendance/face-kiosk" onClick={closeMobile}>
                    <i className="bi bi-person-bounding-box text-success" /> AI Face Kiosk
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/attendance/corrections" onClick={closeMobile}>
                    <i className="bi bi-pencil-square" /> Regularization Queue
                  </NavLink>
                </li>
                {isSupervisorOrAdmin && (
                  <li>
                    <NavLink to="/devices" onClick={closeMobile}>
                      <i className="bi bi-hdd-network" /> Biometric Devices
                    </NavLink>
                  </li>
                )}
                <li>
                  <NavLink to="/leave" onClick={closeMobile}>
                    <i className="bi bi-airplane" /> Leave Management
                  </NavLink>
                </li>

                {(isPayrollMaker || isPayrollApprover || isAuditor || isHrOrAdmin) && (
                  <>
                    <li className="nav-category">Payroll &amp; Statutory</li>
                    {(isPayrollMaker || isPayrollApprover || isAuditor) && (
                      <li>
                        <NavLink to="/payroll" onClick={closeMobile}>
                          <i className="bi bi-cash-stack" /> Payroll Engine
                        </NavLink>
                      </li>
                    )}
                    {(isHrOrAdmin || isPayrollApprover || isAuditor) && (
                      <li>
                        <NavLink to="/compliance" onClick={closeMobile}>
                          <i className="bi bi-shield-lock" /> PF / ESIC / Tax
                        </NavLink>
                      </li>
                    )}
                  </>
                )}

                <li className="nav-category">Governance &amp; Reports</li>
                <li>
                  <NavLink to="/reporting" onClick={closeMobile}>
                    <i className="bi bi-file-earmark-bar-graph" /> Reports &amp; Muster
                  </NavLink>
                </li>
                {(isHrOrAdmin || isAuditor) && (
                  <li>
                    <NavLink to="/documents" onClick={closeMobile}>
                      <i className="bi bi-folder2-open" /> Document Vault
                    </NavLink>
                  </li>
                )}
                {(isAdmin || isAuditor) && (
                  <li>
                    <NavLink to="/audit" onClick={closeMobile}>
                      <i className="bi bi-journal-text" /> Audit Logs
                    </NavLink>
                  </li>
                )}
                {isAdmin && (
                  <>
                    <li>
                      <NavLink to="/accounts/admin/users" onClick={closeMobile}>
                        <i className="bi bi-person-gear" /> Users &amp; Approvals
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to="/subscriptions" onClick={closeMobile}>
                        <i className="bi bi-credit-card" /> SaaS Subscription
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to="/accounts/admin/database-status" onClick={closeMobile}>
                        <i className="bi bi-database-check" /> Database Status
                      </NavLink>
                    </li>
                  </>
                )}
              </>
            )}
          </ul>
        </div>

        <div id="page-content-wrapper">
          <nav className="top-navbar d-flex justify-content-between align-items-center gap-2 no-print">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={handleToggleSidebar}
              >
                <i className="bi bi-list fs-5" />
              </button>

              {activeCompany && (
                <div className="d-flex align-items-center gap-2">
                  <span className="badge badge-tenant px-2 py-1">
                    <i className="bi bi-building me-1" />
                    {activeCompany.code}
                  </span>
                  {(isSuper || !user?.company) && companies.length > 1 ? (
                    <select
                      className="form-select form-select-sm"
                      style={{ width: 'auto' }}
                      value={activeCompany._id}
                      onChange={(e) => switchCompany(e.target.value)}
                    >
                      {companies.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.display_name} ({c.code})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="fw-semibold small text-dark d-none d-sm-inline">
                      {activeCompany.display_name}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="d-flex align-items-center gap-3">
              <span className="text-muted small d-none d-md-inline">
                <i className="bi bi-calendar3 me-1" />
                {todayLabel}
              </span>

              <div className="dropdown">
                <button
                  className="btn btn-sm btn-light border dropdown-toggle d-flex align-items-center gap-2"
                  type="button"
                  data-bs-toggle="dropdown"
                >
                  <i className="bi bi-person-circle text-primary" />
                  <span className="fw-semibold">{user?.username}</span>
                  <span className="badge bg-primary-subtle text-primary d-none d-sm-inline">
                    {user?.role_display}
                  </span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                  <li>
                    <Link className="dropdown-item" to="/profile">
                      <i className="bi bi-person me-2" /> My Profile
                    </Link>
                  </li>
                  <li>
                    <hr className="dropdown-divider" />
                  </li>
                  <li>
                    <button
                      type="button"
                      className="dropdown-item text-danger"
                      onClick={() => {
                        logout();
                        navigate('/login');
                      }}
                    >
                      <i className="bi bi-box-arrow-right me-2" /> Sign Out
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </nav>

          <main className="main-container">
            {alerts.length > 0 && (
              <div className="mb-3 no-print">
                {alerts.map((a) => (
                  <div
                    key={a.id}
                    className={`alert alert-${
                      a.type === 'error' ? 'danger' : a.type
                    } alert-dismissible fade show py-2 small`}
                  >
                    {a.text}
                    <button
                      type="button"
                      className="btn-close btn-sm"
                      onClick={() => dismissAlert(a.id)}
                    />
                  </div>
                ))}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
