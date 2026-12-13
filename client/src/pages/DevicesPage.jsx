import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function DevicesPage() {
  const { isAdmin, addAlert } = useAuth();
  const [data, setData] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    device_code: '',
    vendor: 'eSSL Security',
    model: 'BioPro 5000',
    serial_no: '',
    connection_type: 'HTTP_PUSH',
  });

  const load = useCallback(() => {
    apiRequest('/api/devices').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/devices', { method: 'POST', body: form });
      addAlert('Biometric device registered!', 'success');
      setShowAdd(false);
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (!data) return <div className="card p-4">Loading devices...</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Biometric Device Network &amp; Ingestion</h4>
          <p className="text-muted small mb-0">
            REST Endpoint: <code>POST /api/v1/device/punches</code> (SHA-256 Deduplication)
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowAdd((v) => !v)}
          >
            + Register Device
          </button>
        )}
      </div>

      {showAdd && (
        <div className="card border-0 shadow-sm p-4 mb-4">
          <form onSubmit={handleCreate} className="row g-3">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Device Code *"
                required
                onChange={(e) => setForm({ ...form, device_code: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Vendor"
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Model"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Serial No *"
                required
                onChange={(e) => setForm({ ...form, serial_no: e.target.value })}
              />
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-success btn-sm">
                Save Device
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white fw-bold">
          Registered Terminals ({data.devices.length})
        </div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Code</th>
                <th>Vendor / Model</th>
                <th>Serial</th>
                <th>API Key</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.devices.map((d) => (
                <tr key={d._id}>
                  <td>
                    <strong>{d.device_code}</strong>
                  </td>
                  <td>
                    {d.vendor} {d.model}
                  </td>
                  <td>{d.serial_no}</td>
                  <td>
                    <code>{d.api_key}</code>
                  </td>
                  <td>
                    <span className="badge bg-success">{d.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white fw-bold">
          Recent Raw Punches ({data.recent_punches.length})
        </div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Device</th>
                <th>Badge ID</th>
                <th>Employee</th>
                <th>Punch Time</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_punches.map((p) => (
                <tr key={p._id}>
                  <td>{p.device?.device_code}</td>
                  <td>{p.device_user_code}</td>
                  <td>{p.employee ? `${p.employee.employee_code} - ${p.employee.first_name}` : 'Unmapped'}</td>
                  <td>{new Date(p.punch_at_utc).toLocaleString()}</td>
                  <td>{p.punch_type}</td>
                  <td>
                    <span
                      className={`badge ${
                        p.processing_status === 'PROCESSED' ? 'bg-success' : 'bg-danger'
                      }`}
                    >
                      {p.processing_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
