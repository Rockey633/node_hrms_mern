import { useEffect, useState } from 'react';
import { apiRequest } from '../utils/api';

export default function DatabaseStatusPage() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    apiRequest('/api/accounts/admin/database-status')
      .then((d) => setStatus(d))
      .catch(() => setStatus(null));
  }, []);

  if (!status) return <div className="card p-4">Loading database status...</div>;

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '720px' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">
          <i className="bi bi-database-check text-primary me-2" />
          Database Status
        </h4>
        <span className={`badge ${status.connected ? 'bg-success' : 'bg-danger'}`}>
          {status.connected ? 'CONNECTED' : 'DISCONNECTED'}
        </span>
      </div>
      <div className="row g-3 small mb-3">
        <div className="col-sm-6">
          <div className="text-muted">Engine</div>
          <div className="fw-semibold">{status.engine}</div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Database Name</div>
          <div className="fw-semibold">{status.db_name}</div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Host</div>
          <div className="fw-semibold">{status.host}</div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Collections Count</div>
          <div className="fw-semibold">{status.collection_count}</div>
        </div>
      </div>
      <div className="small text-muted">
        <strong>Collections:</strong> {(status.collections || []).join(', ')}
      </div>
    </div>
  );
}
