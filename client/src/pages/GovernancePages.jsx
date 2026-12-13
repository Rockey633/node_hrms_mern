import { useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';

export function DocumentsVaultPage() {
  const [docs, setDocs] = useState([]);
  useEffect(() => {
    apiRequest('/api/documents').then(setDocs).catch(() => {});
  }, []);

  return (
    <>
      <h4 className="fw-bold mb-3">Private Encrypted Document Vault</h4>
      <div className="table-responsive shadow-sm">
        <table className="table table-sm mb-0">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Employee</th>
              <th>Vault Key</th>
              <th>Encrypted</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d._id}>
                <td>{d.title}</td>
                <td>
                  <span className="badge bg-secondary">{d.category}</span>
                </td>
                <td>{d.employee ? d.employee.employee_code : 'Company'}</td>
                <td>
                  <code>{d.private_file_key}</code>
                </td>
                <td>{d.is_encrypted ? '🔒 AES-256' : 'Standard'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    apiRequest('/api/audit').then(setLogs).catch(() => {});
  }, []);

  return (
    <>
      <h4 className="fw-bold mb-3">Forensic Audit Logs</h4>
      <div className="table-responsive shadow-sm">
        <table className="table table-sm mb-0">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l._id}>
                <td>{new Date(l.created_at).toLocaleString()}</td>
                <td>@{l.actor_username}</td>
                <td>
                  <span className="badge bg-primary-subtle text-primary">{l.action}</span>
                </td>
                <td>
                  {l.entity_type} ({l.entity_id})
                </td>
                <td>{l.ip_address || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function SubscriptionsPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    apiRequest('/api/subscriptions').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="card p-4">Loading subscriptions...</div>;

  return (
    <>
      <h4 className="fw-bold mb-3">Commercial SaaS Subscription</h4>
      {data.subscription && (
        <div className="card border-0 shadow-sm p-4 mb-4">
          <h6 className="fw-bold mb-2">Active Tenant Plan</h6>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <div className="fs-5 fw-bold text-primary">
                {data.subscription.plan?.name || 'Standard Plan'}
              </div>
              <div className="small text-muted">
                Valid until: {data.subscription.end_date}
              </div>
            </div>
            <span className="badge bg-success fs-6">{data.subscription.status}</span>
          </div>
        </div>
      )}

      <div className="row g-3">
        {data.plans.map((p) => (
          <div key={p._id} className="col-md-6">
            <div className="card border-0 shadow-sm p-4">
              <h5 className="fw-bold">{p.name}</h5>
              <div className="fs-4 fw-bold text-primary mb-2">₹{p.monthly_price}/month</div>
              <p className="small text-muted mb-2">{p.features_summary}</p>
              <div className="small">
                Max Employees: <strong>{p.max_employees}</strong> &bull; Max Devices:{' '}
                <strong>{p.max_devices}</strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
