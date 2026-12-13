import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export function DailyRegisterPage() {
  const { addAlert } = useAuth();
  const [dateInput, setDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [regModal, setRegModal] = useState(null);
  const [regStatus, setRegStatus] = useState('P');
  const [regReason, setRegReason] = useState('');

  const load = useCallback(async (d) => {
    const res = await apiRequest(`/api/attendance/daily?date=${encodeURIComponent(d)}`);
    setData(res);
    if (res.date_warning) addAlert(res.date_warning, 'warning');
  }, [addAlert]);

  useEffect(() => {
    load(dateInput);
  }, []);

  const handleRegularize = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/attendance/regularize/${regModal}`, {
        method: 'POST',
        body: { status: regStatus, reason: regReason },
      });
      addAlert('Regularization request submitted!', 'success');
      setRegModal(null);
      setRegReason('');
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Daily Attendance Register</h4>
          <p className="text-muted small mb-0">
            Date: <strong>{data?.selected_date || dateInput}</strong>
          </p>
        </div>
        <div className="d-flex gap-2 align-items-center">
          <input
            type="date"
            className="form-control form-control-sm"
            value={dateInput}
            onChange={(e) => {
              setDateInput(e.target.value);
              load(e.target.value);
            }}
          />
          <Link to="/attendance/face-kiosk" className="btn btn-success btn-sm">
            <i className="bi bi-person-bounding-box me-1" /> Face Kiosk
          </Link>
        </div>
      </div>

      {data && (
        <>
          <div className="row g-2 mb-4">
            {[
              ['Present (P)', data.summary.P, 'success'],
              ['Absent (A)', data.summary.A, 'danger'],
              ['Half Day (HD)', data.summary.HD, 'warning'],
              ['Leave (L)', data.summary.L, 'info'],
              ['Missing (MIS)', data.summary.MIS, 'secondary'],
            ].map(([lbl, val, color]) => (
              <div key={lbl} className="col">
                <div className={`card-stat border-start border-4 border-${color} text-center`}>
                  <div className="small text-muted fw-semibold">{lbl}</div>
                  <div className={`fs-4 fw-bold text-${color}`}>{val}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="table-responsive shadow-sm">
            <table className="table table-hover mb-0">
              <thead>
                <tr>
                  <th>Emp Code</th>
                  <th>Employee</th>
                  <th>Shift</th>
                  <th>Status</th>
                  <th>In Time</th>
                  <th>Out Time</th>
                  <th>Worked</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.employee.id}>
                    <td>
                      <strong>{r.employee.employee_code}</strong>
                    </td>
                    <td>{r.employee.full_name}</td>
                    <td>{r.employee.default_shift}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.attendance?.status === 'P'
                            ? 'bg-success'
                            : r.attendance?.status === 'L'
                            ? 'bg-info'
                            : 'bg-secondary'
                        }`}
                      >
                        {r.attendance?.status || 'NOT MARKED'}
                      </span>
                    </td>
                    <td>
                      {r.attendance?.in_time
                        ? new Date(r.attendance.in_time).toLocaleTimeString()
                        : '-'}
                    </td>
                    <td>
                      {r.attendance?.out_time
                        ? new Date(r.attendance.out_time).toLocaleTimeString()
                        : '-'}
                    </td>
                    <td>
                      {r.attendance
                        ? `${Math.floor(r.attendance.worked_minutes / 60)}h ${
                            r.attendance.worked_minutes % 60
                          }m`
                        : '-'}
                    </td>
                    <td>
                      {r.attendance && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setRegModal(r.attendance.id)}
                        >
                          Regularize
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {regModal && (
        <div className="card border-0 shadow-lg p-4 mt-4" style={{ maxWidth: '500px' }}>
          <h6 className="fw-bold mb-3">Request Attendance Regularization</h6>
          <form onSubmit={handleRegularize}>
            <div className="mb-2">
              <label className="form-label small fw-semibold">Requested Status</label>
              <select
                className="form-select form-select-sm"
                value={regStatus}
                onChange={(e) => setRegStatus(e.target.value)}
              >
                <option value="P">Present (P)</option>
                <option value="HD">Half Day (HD)</option>
                <option value="OD">On Duty (OD)</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Reason *</label>
              <textarea
                className="form-control form-control-sm"
                required
                rows="2"
                value={regReason}
                onChange={(e) => setRegReason(e.target.value)}
              />
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm">
                Submit
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setRegModal(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function AttendanceCorrectionsPage() {
  const { isHrOrAdmin, addAlert } = useAuth();
  const [list, setList] = useState([]);

  const load = useCallback(() => {
    apiRequest('/api/attendance/corrections').then(setList).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleReview = async (id, action) => {
    try {
      const res = await apiRequest(`/api/attendance/corrections/${id}/review`, {
        method: 'POST',
        body: { action },
      });
      addAlert(res.detail, 'success');
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <>
      <h4 className="fw-bold mb-3">Attendance Regularization Queue</h4>
      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Date</th>
              <th>Requested</th>
              <th>Reason</th>
              <th>Status</th>
              {isHrOrAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td>
                  {c.employee?.employee_code} - {c.employee?.first_name}
                </td>
                <td>{c.attendance_day?.work_date}</td>
                <td>
                  <span className="badge bg-info text-dark">{c.requested_status}</span>
                </td>
                <td>{c.reason}</td>
                <td>
                  <span
                    className={`badge ${
                      c.status === 'APPROVED'
                        ? 'bg-success'
                        : c.status === 'REJECTED'
                        ? 'bg-danger'
                        : 'bg-warning text-dark'
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                {isHrOrAdmin && (
                  <td>
                    {c.status === 'PENDING' && (
                      <div className="d-flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleReview(c._id, 'APPROVE')}
                          className="btn btn-success btn-sm"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(c._id, 'REJECT')}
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
