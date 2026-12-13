import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

const ROLES = [
  ['EMPLOYEE', 'Employee'],
  ['HR_MANAGER', 'HR Manager'],
  ['SITE_SUPERVISOR', 'Site Supervisor'],
  ['PAYROLL_MAKER', 'Payroll Maker'],
  ['PAYROLL_APPROVER', 'Payroll Approver'],
  ['AUDITOR', 'Auditor'],
  ['COMPANY_ADMIN', 'Company Admin'],
  ['SAAS_SUPER_ADMIN', 'SaaS Super Admin'],
];

export default function AdminUsersPage() {
  const { addAlert } = useAuth();
  const [users, setUsers] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    role: 'EMPLOYEE',
    password: '',
  });

  const loadUsers = useCallback(async () => {
    const data = await apiRequest('/api/accounts/admin/users');
    setUsers(data.users || []);
    setPendingCount(data.pending_count || 0);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggle = async (u) => {
    try {
      const res = await apiRequest(`/api/accounts/admin/users/${u.id}/toggle-status`, {
        method: 'POST',
      });
      addAlert(res.detail, res.is_active ? 'success' : 'warning');
      loadUsers();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/accounts/admin/users', {
        method: 'POST',
        body: form,
      });
      addAlert(res.detail, 'success');
      setShowCreate(false);
      setForm({
        username: '',
        first_name: '',
        last_name: '',
        email: '',
        role: 'EMPLOYEE',
        password: '',
      });
      loadUsers();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Users, Roles &amp; Pending Approvals</h4>
          <p className="text-muted small mb-0">
            Approve self-registered users or create role-specific staff accounts.
          </p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          {pendingCount > 0 && (
            <span className="badge bg-warning text-dark">
              {pendingCount} Pending Approval
            </span>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreate((v) => !v)}
          >
            <i className="bi bi-person-plus-fill me-1" /> Create User
          </button>
        </div>
      </div>

      {showCreate && (
        <div className="card border-0 shadow-sm p-4 mb-4">
          <h6 className="fw-bold mb-3">Create New System User</h6>
          <form onSubmit={handleCreate} className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Username *</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">First Name</label>
              <input
                type="text"
                className="form-control"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Last Name</label>
              <input
                type="text"
                className="form-control"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Email</label>
              <input
                type="email"
                className="form-control"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Role</label>
              <select
                className="form-select"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                {ROLES.map(([c, l]) => (
                  <option key={c} value={c}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Password *</label>
              <input
                type="password"
                className="form-control"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-success btn-sm">
                Save User
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Username</th>
              <th>Full Name</th>
              <th>Company</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>@{u.username}</strong>
                </td>
                <td>{u.full_name}</td>
                <td>{u.company ? u.company.code : 'Global'}</td>
                <td>
                  <span className="badge bg-primary-subtle text-primary">{u.role_display}</span>
                </td>
                <td>
                  {u.is_active ? (
                    <span className="badge bg-success">Active</span>
                  ) : (
                    <span className="badge bg-warning text-dark">Pending Approval</span>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => handleToggle(u)}
                    className={`btn btn-sm ${
                      u.is_active ? 'btn-outline-danger' : 'btn-success'
                    }`}
                  >
                    {u.is_active ? 'Deactivate' : 'Approve & Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
