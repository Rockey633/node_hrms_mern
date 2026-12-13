import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export function EmployeeListPage() {
  const { isHrOrAdmin } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [q, setQ] = useState('');
  const [dept, setDept] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (dept) params.set('department', dept);
    if (status) params.set('status', status);

    const [empRes, orgRes] = await Promise.all([
      apiRequest(`/api/employees?${params.toString()}`),
      apiRequest('/api/organization'),
    ]);
    setEmployees(empRes.employees || []);
    setDepartments(orgRes.departments || []);
  }, [q, dept, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Onroll Employee Master</h4>
          <p className="text-muted small mb-0">
            Active &amp; lifecycle-tracked employees with masked statutory &amp; banking info
          </p>
        </div>
        {isHrOrAdmin && (
          <Link to="/employees/create" className="btn btn-primary btn-sm">
            <i className="bi bi-person-plus-fill me-1" /> Add Employee
          </Link>
        )}
      </div>

      <div className="card border-0 shadow-sm p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search code or name..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PROBATION">Probation</option>
              <option value="EXITED">Exited</option>
            </select>
          </div>
          <div className="col-md-2">
            <button type="button" className="btn btn-outline-secondary btn-sm w-100" onClick={load}>
              Filter
            </button>
          </div>
        </div>
      </div>

      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Emp Code</th>
              <th>Name</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Badge ID</th>
              <th>Face Kiosk</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id}>
                <td>
                  <strong>{e.employee_code}</strong>
                </td>
                <td>{e.full_name}</td>
                <td>{e.department?.name || '-'}</td>
                <td>{e.designation?.name || '-'}</td>
                <td>{e.device_employee_code || e.employee_code}</td>
                <td>
                  {e.is_face_enrolled ? (
                    <span className="badge bg-success-subtle text-success">Enrolled</span>
                  ) : (
                    <span className="badge bg-secondary-subtle text-secondary">Pending</span>
                  )}
                </td>
                <td>
                  <span className="badge bg-primary-subtle text-primary">{e.onroll_status}</span>
                </td>
                <td>
                  <Link to={`/employees/${e.id}`} className="btn btn-sm btn-outline-primary">
                    Profile
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function EmployeeCreatePage() {
  const { addAlert } = useAuth();
  const navigate = useNavigate();
  const [org, setOrg] = useState({
    branches: [],
    departments: [],
    designations: [],
    sites: [],
    shifts: [],
  });
  const [form, setForm] = useState({
    employee_code: '',
    first_name: '',
    last_name: '',
    mobile: '',
    email: '',
    joining_date: new Date().toISOString().slice(0, 10),
    branch: '',
    department: '',
    designation: '',
    site: '',
    default_shift: '',
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    pan_number: '',
    uan_number: '',
    device_employee_code: '',
  });

  useEffect(() => {
    apiRequest('/api/organization').then(setOrg).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      ['branch', 'department', 'designation', 'site', 'default_shift'].forEach((k) => {
        if (!payload[k]) payload[k] = null;
      });
      const created = await apiRequest('/api/employees', { method: 'POST', body: payload });
      addAlert(`Employee ${created.full_name} (${created.employee_code}) created!`, 'success');
      navigate(`/employees/${created.id}`);
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '900px' }}>
      <h4 className="fw-bold mb-3">Onboard New Employee</h4>
      <form onSubmit={handleSubmit} className="row g-3">
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Employee Code *</label>
          <input
            type="text"
            className="form-control"
            required
            value={form.employee_code}
            onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">First Name *</label>
          <input
            type="text"
            className="form-control"
            required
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
          <label className="form-label small fw-semibold">Mobile *</label>
          <input
            type="text"
            className="form-control"
            required
            value={form.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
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
          <label className="form-label small fw-semibold">Joining Date *</label>
          <input
            type="date"
            className="form-control"
            required
            value={form.joining_date}
            onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Department</label>
          <select
            className="form-select"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          >
            <option value="">-- Select --</option>
            {org.departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Designation</label>
          <select
            className="form-select"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
          >
            <option value="">-- Select --</option>
            {org.designations.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Default Shift</label>
          <select
            className="form-select"
            value={form.default_shift}
            onChange={(e) => setForm({ ...form, default_shift: e.target.value })}
          >
            <option value="">-- Select --</option>
            {org.shifts.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Bank Name</label>
          <input
            type="text"
            className="form-control"
            value={form.bank_name}
            onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Account Number</label>
          <input
            type="text"
            className="form-control"
            value={form.account_number}
            onChange={(e) => setForm({ ...form, account_number: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">IFSC Code</label>
          <input
            type="text"
            className="form-control"
            value={form.ifsc_code}
            onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">PAN Number</label>
          <input
            type="text"
            className="form-control"
            value={form.pan_number}
            onChange={(e) => setForm({ ...form, pan_number: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">UAN (PF)</label>
          <input
            type="text"
            className="form-control"
            value={form.uan_number}
            onChange={(e) => setForm({ ...form, uan_number: e.target.value })}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold">Biometric Badge ID</label>
          <input
            type="text"
            className="form-control"
            placeholder="Defaults to Emp Code"
            value={form.device_employee_code}
            onChange={(e) => setForm({ ...form, device_employee_code: e.target.value })}
          />
        </div>
        <div className="col-12">
          <button type="submit" className="btn btn-primary">
            Create Employee
          </button>
        </div>
      </form>
    </div>
  );
}

export function EmployeeDetailPage() {
  const { id } = useParams();
  const { addAlert } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    apiRequest(`/api/employees/${id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEnrollFace = async () => {
    try {
      const descriptor = Array.from({ length: 128 }, () =>
        Number((Math.random() * 0.2).toFixed(4))
      );
      const res = await apiRequest(`/api/attendance/face-enroll/${id}`, {
        method: 'POST',
        body: { descriptor },
      });
      addAlert(res.message, 'success');
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return <div className="card p-4">Loading employee profile...</div>;

  const { employee: e } = data;

  return (
    <div className="card border-0 shadow-sm p-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div className="d-flex align-items-center gap-3">
          {e.photograph ? (
            <img
              src={e.photograph}
              alt={e.full_name}
              style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : (
            <div className="p-3 rounded-circle bg-primary-subtle text-primary">
              <i className="bi bi-person-badge fs-3" />
            </div>
          )}
          <div>
            <h4 className="fw-bold mb-0">{e.full_name}</h4>
            <div className="text-muted small">
              {e.employee_code} &bull; {e.designation?.name || 'Staff'} ({e.department?.name || 'General'})
            </div>
          </div>
        </div>
        <div className="d-flex gap-2">
          <button type="button" onClick={handleEnrollFace} className="btn btn-outline-success btn-sm">
            <i className="bi bi-person-bounding-box me-1" />{' '}
            {e.is_face_enrolled ? 'Re-Enroll Face Vector' : 'Enroll Face Biometric'}
          </button>
          <Link to="/employees" className="btn btn-outline-secondary btn-sm">
            ← Directory
          </Link>
        </div>
      </div>

      <div className="row g-3 small">
        <div className="col-md-4">
          <strong>Mobile:</strong> {e.mobile}
        </div>
        <div className="col-md-4">
          <strong>Email:</strong> {e.email || '-'}
        </div>
        <div className="col-md-4">
          <strong>Joining Date:</strong> {e.joining_date}
        </div>
        <div className="col-md-4">
          <strong>Bank:</strong> {e.bank_name || '-'} ({e.masked_bank})
        </div>
        <div className="col-md-4">
          <strong>IFSC:</strong> {e.ifsc_code || '-'}
        </div>
        <div className="col-md-4">
          <strong>PAN (Masked):</strong> {e.masked_pan}
        </div>
        <div className="col-md-4">
          <strong>UAN:</strong> {e.uan_number || '-'}
        </div>
        <div className="col-md-4">
          <strong>Badge ID:</strong> {e.device_employee_code || e.employee_code}
        </div>
        <div className="col-md-4">
          <strong>Status:</strong> <span className="badge bg-success">{e.onroll_status}</span>
        </div>
      </div>
    </div>
  );
}
