import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export function PayrollDashboardPage() {
  const { isPayrollMaker } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/api/payroll/dashboard').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="card p-4">Loading payroll engine...</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Payroll Engine &amp; Maker-Checker Runs</h4>
          <p className="text-muted small mb-0">
            10-step automated calculation with EPF, PT, attendance proration &amp; lock audit
          </p>
        </div>
        {isPayrollMaker && (
          <Link to="/payroll/process" className="btn btn-primary btn-sm">
            <i className="bi bi-currency-rupee me-1" /> Process New Payroll Run
          </Link>
        )}
      </div>

      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Period</th>
              <th>Status</th>
              <th>Total Gross</th>
              <th>Total Deductions</th>
              <th>Net Payable</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.runs.map((r) => (
              <tr key={r._id}>
                <td>
                  <strong>
                    {r.period_start} to {r.period_end}
                  </strong>
                </td>
                <td>
                  <span
                    className={`badge ${
                      r.status === 'LOCKED'
                        ? 'bg-success'
                        : r.status === 'MAKER_SUBMITTED'
                        ? 'bg-primary'
                        : 'bg-warning text-dark'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td>₹{Number(r.total_gross).toFixed(2)}</td>
                <td className="text-danger">₹{Number(r.total_deductions).toFixed(2)}</td>
                <td className="fw-bold text-success">₹{Number(r.total_net).toFixed(2)}</td>
                <td>
                  <Link to={`/payroll/runs/${r._id}`} className="btn btn-sm btn-outline-primary">
                    Open Sheet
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

export function PayrollProcessPage() {
  const { addAlert } = useAuth();
  const navigate = useNavigate();
  const [payGroups, setPayGroups] = useState([]);
  const [form, setForm] = useState({
    period_start: new Date().toISOString().slice(0, 8) + '01',
    period_end: new Date().toISOString().slice(0, 10),
    pay_group_id: '',
  });

  useEffect(() => {
    apiRequest('/api/payroll/dashboard').then((d) => {
      setPayGroups(d.pay_groups || []);
      if (d.pay_groups?.[0]) {
        setForm((prev) => ({ ...prev, pay_group_id: d.pay_groups[0]._id }));
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/payroll/process', {
        method: 'POST',
        body: form,
      });
      addAlert(res.detail, 'success');
      navigate(`/payroll/runs/${res.run._id}`);
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '580px' }}>
      <h4 className="fw-bold mb-3">Process Payroll Run</h4>
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label small fw-semibold">Pay Group</label>
          <select
            className="form-select"
            value={form.pay_group_id}
            onChange={(e) => setForm({ ...form, pay_group_id: e.target.value })}
          >
            <option value="">Default Monthly</option>
            {payGroups.map((pg) => (
              <option key={pg._id} value={pg._id}>
                {pg.name}
              </option>
            ))}
          </select>
        </div>
        <div className="row g-2 mb-3">
          <div className="col-6">
            <label className="form-label small fw-semibold">Period Start</label>
            <input
              type="date"
              className="form-control"
              required
              value={form.period_start}
              onChange={(e) => setForm({ ...form, period_start: e.target.value })}
            />
          </div>
          <div className="col-6">
            <label className="form-label small fw-semibold">Period End</label>
            <input
              type="date"
              className="form-control"
              required
              value={form.period_end}
              onChange={(e) => setForm({ ...form, period_end: e.target.value })}
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">
          Calculate Payroll Preview
        </button>
      </form>
    </div>
  );
}

export function PayrollRunDetailPage() {
  const { id } = useParams();
  const { isPayrollMaker, isPayrollApprover, addAlert } = useAuth();
  const [data, setData] = useState(null);
  const [reopenReason, setReopenReason] = useState('');

  const load = useCallback(() => {
    apiRequest(`/api/payroll/runs/${id}`).then(setData).catch(() => {});
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (action) => {
    try {
      const res = await apiRequest(`/api/payroll/runs/${id}/action`, {
        method: 'POST',
        body: { action, reopen_reason: reopenReason },
      });
      addAlert(res.detail, 'success');
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (!data) return <div className="card p-4">Loading payroll run...</div>;
  const { run, items } = data;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">
            Payroll Sheet ({run.period_start} to {run.period_end})
          </h4>
          <span className="badge bg-primary">{run.status}</span>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {isPayrollMaker && run.status !== 'LOCKED' && (
            <button
              type="button"
              onClick={() => handleAction('SUBMIT_FOR_APPROVAL')}
              className="btn btn-info btn-sm text-white"
            >
              Submit for Approval (Maker)
            </button>
          )}
          {isPayrollApprover && run.status !== 'LOCKED' && (
            <button
              type="button"
              onClick={() => handleAction('APPROVE_AND_LOCK')}
              className="btn btn-success btn-sm"
            >
              Approve &amp; Lock (Checker)
            </button>
          )}
        </div>
      </div>

      {isPayrollApprover && run.status === 'LOCKED' && (
        <div className="card border-0 shadow-sm p-3 mb-3">
          <div className="input-group input-group-sm">
            <input
              type="text"
              className="form-control"
              placeholder="Audit reason to reopen locked payroll..."
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
            />
            <button
              type="button"
              onClick={() => handleAction('REOPEN')}
              className="btn btn-warning"
            >
              Reopen Run
            </button>
          </div>
        </div>
      )}

      <div className="table-responsive shadow-sm">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              <th>Emp Code</th>
              <th>Employee</th>
              <th>Paid Days</th>
              <th>LOP</th>
              <th>Gross (₹)</th>
              <th>Deductions (₹)</th>
              <th>Net Pay (₹)</th>
              <th>Payslip</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it._id}>
                <td>{it.employee?.employee_code}</td>
                <td>
                  {it.employee?.first_name} {it.employee?.last_name}
                </td>
                <td>{it.paid_days}</td>
                <td>{it.lop_days}</td>
                <td>₹{Number(it.gross).toFixed(2)}</td>
                <td className="text-danger">₹{Number(it.deductions).toFixed(2)}</td>
                <td className="fw-bold text-success">₹{Number(it.net).toFixed(2)}</td>
                <td>
                  <Link
                    to={`/payroll/payslip/${it._id}`}
                    className="btn btn-sm btn-outline-primary"
                  >
                    Payslip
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

export function PayslipPage() {
  const { itemId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/api/payroll/payslip/${itemId}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [itemId]);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return <div className="card p-4">Loading payslip...</div>;

  const { company, item, employee, run, earnings, deductions } = data;

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3 no-print">
        <h5 className="fw-bold mb-0">Employee Payslip</h5>
        <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
          <i className="bi bi-printer me-1" /> Print Payslip
        </button>
      </div>
      <div className="border-bottom pb-3 mb-3 d-flex justify-content-between">
        <div>
          <h4 className="fw-bold mb-0">{company.legal_name}</h4>
          <div className="text-muted small">{company.address}</div>
        </div>
        <div className="text-end small">
          <strong>Period:</strong> {run.period_start} to {run.period_end}
          <br />
          <strong>Status:</strong> {run.status}
        </div>
      </div>
      <div className="row g-2 small mb-3 bg-light p-3 rounded">
        <div className="col-6">
          <strong>Employee:</strong> {employee.first_name} {employee.last_name} (
          {employee.employee_code})
        </div>
        <div className="col-6">
          <strong>Paid Days / LOP:</strong> {item.paid_days} / {item.lop_days}
        </div>
      </div>
      <div className="row g-3">
        <div className="col-md-6">
          <table className="table table-sm table-bordered">
            <thead>
              <tr>
                <th>Earnings</th>
                <th className="text-end">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {earnings.map((e) => (
                <tr key={e._id}>
                  <td>{e.description}</td>
                  <td className="text-end">₹{Number(e.amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="col-md-6">
          <table className="table table-sm table-bordered">
            <thead>
              <tr>
                <th>Deductions</th>
                <th className="text-end">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {deductions.map((d) => (
                <tr key={d._id}>
                  <td>{d.description}</td>
                  <td className="text-end">₹{Number(d.amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="p-3 bg-success-subtle rounded d-flex justify-content-between align-items-center mt-2">
        <span className="fw-bold">Net Salary Payable</span>
        <h4 className="fw-bold text-success mb-0">₹{Number(item.net).toFixed(2)}</h4>
      </div>
    </div>
  );
}

export function MyPayslipsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/api/payroll/my-payslips').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="card p-4">Loading payslips...</div>;

  return (
    <>
      <h4 className="fw-bold mb-3">My Locked Payslips (ESS)</h4>
      {data.payslips.length === 0 ? (
        <div className="card p-4 text-muted">No locked payslips available yet.</div>
      ) : (
        <div className="table-responsive shadow-sm">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>Period</th>
                <th>Paid Days</th>
                <th>Gross</th>
                <th>Net</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {data.payslips.map((p) => (
                <tr key={p._id}>
                  <td>
                    {p.payroll_run.period_start} to {p.payroll_run.period_end}
                  </td>
                  <td>{p.paid_days}</td>
                  <td>₹{Number(p.gross).toFixed(2)}</td>
                  <td className="fw-bold text-success">₹{Number(p.net).toFixed(2)}</td>
                  <td>
                    <Link
                      to={`/payroll/payslip/${p._id}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      View / Print
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
