import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, downloadAuthenticatedCsv } from '../utils/api';

export function CompliancePage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/api/compliance').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="card p-4">Loading statutory compliance...</div>;

  return (
    <>
      <h4 className="fw-bold mb-3">Statutory Compliance (EPF / ESIC / PT / TDS)</h4>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card-stat border-start border-4 border-primary">
            <div className="small text-muted">Latest Run EPF Total</div>
            <h4 className="fw-bold mb-0">₹{Number(data.pf_total).toFixed(2)}</h4>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card-stat border-start border-4 border-info">
            <div className="small text-muted">Latest Run ESIC Total</div>
            <h4 className="fw-bold mb-0">₹{Number(data.esi_total).toFixed(2)}</h4>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card-stat border-start border-4 border-warning">
            <div className="small text-muted">Latest Run PT Total</div>
            <h4 className="fw-bold mb-0">₹{Number(data.pt_total).toFixed(2)}</h4>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white fw-bold">Configured Statutory Rules</div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Type</th>
                <th>Rule</th>
                <th>Employee %</th>
                <th>Employer %</th>
                <th>Ceiling</th>
              </tr>
            </thead>
            <tbody>
              {data.rules.map((r) => (
                <tr key={r._id}>
                  <td>
                    <span className="badge bg-primary">{r.rule_type}</span>
                  </td>
                  <td>{r.name}</td>
                  <td>{r.employee_rate}%</td>
                  <td>{r.employer_rate}%</td>
                  <td>₹{r.wage_ceiling}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white fw-bold">Compliance Filings &amp; Challans</div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Filing</th>
                <th>Period</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Ack No</th>
              </tr>
            </thead>
            <tbody>
              {data.filings.map((f) => (
                <tr key={f._id}>
                  <td>{f.filing_type}</td>
                  <td>{f.period}</td>
                  <td>{f.due_date}</td>
                  <td>
                    <span className="badge bg-success">{f.status}</span>
                  </td>
                  <td>{f.acknowledgement_no || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export function ReportingIndexPage() {
  return (
    <>
      <h4 className="fw-bold mb-3">Reports &amp; Statutory Exports</h4>
      <div className="row g-3">
        {[
          ['Monthly Muster Roll', '1-31 day grid with P/A/L/WO & CSV export', '/reporting/muster-roll', 'bi-calendar3'],
          ['Bank Advice (NEFT)', 'Masked bank accounts & net transfer amounts CSV', '/reporting/bank-advice', 'bi-bank'],
          ['Payroll Register', 'Full run register breakdown by employee', '/reporting/payroll-register', 'bi-file-earmark-spreadsheet'],
          ['Device Sync Report', 'Biometric punch batch audit & logs', '/reporting/device-sync', 'bi-hdd-network'],
        ].map(([title, desc, to, icon]) => (
          <div key={title} className="col-md-6">
            <div className="card border-0 shadow-sm p-4 h-100 d-flex justify-content-between">
              <div>
                <i className={`bi ${icon} fs-2 text-primary mb-2 d-block`} />
                <h5 className="fw-bold">{title}</h5>
                <p className="text-muted small">{desc}</p>
              </div>
              <Link to={to} className="btn btn-outline-primary btn-sm align-self-start">
                Open Report →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function MusterRollPage() {
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    apiRequest(`/api/reporting/muster-roll?year=${year}&month=${month}`)
      .then(setData)
      .catch(() => {});
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h4 className="fw-bold mb-0">
          Monthly Muster Roll {data ? `— ${data.month_name} ${data.year}` : ''}
        </h4>
        <div className="d-flex gap-2">
          <select
            className="form-select form-select-sm"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                Month {m}
              </option>
            ))}
          </select>
          <input
            type="number"
            className="form-control form-control-sm"
            style={{ width: '90px' }}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() =>
              downloadAuthenticatedCsv(
                `/api/reporting/muster-roll.csv?year=${year}&month=${month}`,
                `Muster_Roll_${month}_${year}.csv`
              )
            }
          >
            Export CSV
          </button>
        </div>
      </div>

      {data && (
        <div className="table-responsive shadow-sm">
          <table className="table table-sm table-bordered mb-0">
            <thead>
              <tr>
                <th className="sticky-col-1">Code</th>
                <th className="sticky-col-2">Employee</th>
                {data.days_range.map((d) => (
                  <th key={d} className="text-center">
                    {d}
                  </th>
                ))}
                <th>P</th>
                <th>A</th>
                <th>L</th>
              </tr>
            </thead>
            <tbody>
              {data.muster_data.map((r) => (
                <tr key={r.employee.id}>
                  <td className="sticky-col-1 fw-bold">{r.employee.employee_code}</td>
                  <td className="sticky-col-2">{r.employee.full_name}</td>
                  {r.days.map((st, idx) => (
                    <td key={idx} className="text-center small">
                      {st}
                    </td>
                  ))}
                  <td className="fw-bold text-success">{r.present_total}</td>
                  <td className="fw-bold text-danger">{r.absent_total}</td>
                  <td className="fw-bold text-info">{r.leave_total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function BankAdvicePage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/api/reporting/bank-advice').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="card p-4">Loading bank advice...</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">Bank Advice Report (Masked Accounts)</h4>
        {data.latest_run && (
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() =>
              downloadAuthenticatedCsv(
                '/api/reporting/bank-advice.csv',
                `Bank_Advice_${data.latest_run.period_start}.csv`
              )
            }
          >
            Export NEFT CSV
          </button>
        )}
      </div>

      <div className="table-responsive shadow-sm">
        <table className="table table-sm mb-0">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Bank</th>
              <th>Masked Account</th>
              <th>IFSC</th>
              <th>Net (₹)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id}>
                <td>{it.employee_code}</td>
                <td>{it.employee_name}</td>
                <td>{it.bank_name}</td>
                <td>
                  <code>{it.masked_account}</code>
                </td>
                <td>{it.ifsc_code}</td>
                <td className="fw-bold">₹{Number(it.net).toFixed(2)}</td>
                <td>
                  <span className="badge bg-success">{it.payment_status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function PayrollRegisterPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    apiRequest('/api/reporting/payroll-register').then(setData).catch(() => {});
  }, []);
  if (!data) return <div className="card p-4">Loading register...</div>;
  return (
    <>
      <h4 className="fw-bold mb-3">Payroll Register</h4>
      <div className="table-responsive shadow-sm">
        <table className="table table-sm mb-0">
          <thead>
            <tr>
              <th>Code</th>
              <th>Employee</th>
              <th>Paid Days</th>
              <th>Gross</th>
              <th>Deductions</th>
              <th>Net</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it._id}>
                <td>{it.employee?.employee_code}</td>
                <td>
                  {it.employee?.first_name} {it.employee?.last_name}
                </td>
                <td>{it.paid_days}</td>
                <td>₹{Number(it.gross).toFixed(2)}</td>
                <td>₹{Number(it.deductions).toFixed(2)}</td>
                <td className="fw-bold">₹{Number(it.net).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function DeviceSyncReportPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    apiRequest('/api/reporting/device-sync').then(setData).catch(() => {});
  }, []);
  if (!data) return <div className="card p-4">Loading sync logs...</div>;
  return (
    <>
      <h4 className="fw-bold mb-3">Biometric Device Sync Report</h4>
      <div className="table-responsive shadow-sm">
        <table className="table table-sm mb-0">
          <thead>
            <tr>
              <th>Device</th>
              <th>Time</th>
              <th>Received</th>
              <th>Duplicates</th>
              <th>Failed</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.sync_logs.map((l) => (
              <tr key={l._id}>
                <td>{l.device?.device_code}</td>
                <td>{new Date(l.sync_time).toLocaleString()}</td>
                <td>{l.received_count}</td>
                <td>{l.duplicate_count}</td>
                <td>{l.failed_count}</td>
                <td>
                  <span className="badge bg-success">{l.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
