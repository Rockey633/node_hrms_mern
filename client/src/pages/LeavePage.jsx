import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export function LeaveDashboardPage() {
  const { isHrOrAdmin, addAlert } = useAuth();
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    apiRequest('/api/leave').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (id, action) => {
    try {
      const res = await apiRequest(`/api/leave/${id}/action`, {
        method: 'POST',
        body: { action },
      });
      addAlert(res.detail, action === 'APPROVE' ? 'success' : 'warning');
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (!data) return <div className="card p-4">Loading leave management...</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Leave Management</h4>
          <p className="text-muted small mb-0">
            Pending: <strong>{data.pending_count}</strong> &bull; Approved:{' '}
            <strong>{data.approved_count}</strong>
          </p>
        </div>
        <Link to="/leave/apply" className="btn btn-primary btn-sm">
          <i className="bi bi-calendar-plus me-1" /> Apply Leave
        </Link>
      </div>

      <div className="row g-2 mb-4">
        {data.leave_types.map((lt) => (
          <div key={lt._id} className="col-md-4">
            <div className="card-stat">
              <div className="fw-bold">
                {lt.name} ({lt.code})
              </div>
              <div className="small text-muted">
                Quota: {lt.annual_quota} days/yr &bull; {lt.is_paid ? 'Paid Leave' : 'Unpaid'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>Dates</th>
              <th>Days</th>
              <th>Reason</th>
              <th>Status</th>
              {isHrOrAdmin && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {data.applications.map((a) => (
              <tr key={a._id}>
                <td>
                  {a.employee?.employee_code} - {a.employee?.first_name} {a.employee?.last_name}
                </td>
                <td>{a.leave_type?.code}</td>
                <td>
                  {a.from_date} to {a.to_date}
                </td>
                <td>{a.total_days}</td>
                <td>{a.reason}</td>
                <td>
                  <span
                    className={`badge ${
                      a.status === 'APPROVED'
                        ? 'bg-success'
                        : a.status === 'REJECTED'
                        ? 'bg-danger'
                        : 'bg-warning text-dark'
                    }`}
                  >
                    {a.status}
                  </span>
                </td>
                {isHrOrAdmin && (
                  <td>
                    {a.status === 'PENDING' && (
                      <div className="d-flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleAction(a._id, 'APPROVE')}
                          className="btn btn-success btn-sm"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(a._id, 'REJECT')}
                          className="btn btn-danger btn-sm"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function ApplyLeavePage() {
  const { isEmployeeOnly, addAlert } = useAuth();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [form, setForm] = useState({
    employee_id: '',
    leave_type_id: '',
    from_date: new Date().toISOString().slice(0, 10),
    to_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  useEffect(() => {
    Promise.all([
      apiRequest('/api/leave'),
      isEmployeeOnly ? Promise.resolve({ employees: [] }) : apiRequest('/api/employees'),
    ]).then(([lData, eData]) => {
      setLeaveTypes(lData.leave_types || []);
      setEmployees(eData.employees || []);
      setForm((prev) => ({
        ...prev,
        leave_type_id: lData.leave_types?.[0]?._id || '',
        employee_id: eData.employees?.[0]?.id || '',
      }));
    });
  }, [isEmployeeOnly]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/leave/apply', { method: 'POST', body: form });
      addAlert('Leave application submitted successfully.', 'success');
      navigate('/leave');
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '600px' }}>
      <h4 className="fw-bold mb-3">Apply for Leave</h4>
      <form onSubmit={handleSubmit}>
        {!isEmployeeOnly && (
          <div className="mb-3">
            <label className="form-label small fw-semibold">Employee</label>
            <select
              className="form-select"
              required
              value={form.employee_id}
              onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employee_code} - {e.full_name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="mb-3">
          <label className="form-label small fw-semibold">Leave Type</label>
          <select
            className="form-select"
            required
            value={form.leave_type_id}
            onChange={(e) => setForm({ ...form, leave_type_id: e.target.value })}
          >
            {leaveTypes.map((lt) => (
              <option key={lt._id} value={lt._id}>
                {lt.name} ({lt.code})
              </option>
            ))}
          </select>
        </div>
        <div className="row g-2 mb-3">
          <div className="col-6">
            <label className="form-label small fw-semibold">From Date</label>
            <input
              type="date"
              className="form-control"
              required
              value={form.from_date}
              onChange={(e) => setForm({ ...form, from_date: e.target.value })}
            />
          </div>
          <div className="col-6">
            <label className="form-label small fw-semibold">To Date</label>
            <input
              type="date"
              className="form-control"
              required
              value={form.to_date}
              onChange={(e) => setForm({ ...form, to_date: e.target.value })}
            />
          </div>
        </div>
        <div className="mb-3">
          <label className="form-label small fw-semibold">Reason *</label>
          <textarea
            className="form-control"
            rows="3"
            required
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Submit Application
        </button>
      </form>
    </div>
  );
}
