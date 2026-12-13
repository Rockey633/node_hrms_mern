import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function WorkforcePage() {
  const { isHrOrAdmin, addAlert } = useAuth();
  const [data, setData] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    contractor_code: '',
    company_name: '',
    contact_person: '',
    phone: '',
    gst_number: '',
  });

  const load = useCallback(() => {
    apiRequest('/api/workforce').then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/workforce/contractors', { method: 'POST', body: form });
      addAlert('Contractor agency added successfully.', 'success');
      setShowForm(false);
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  if (!data) return <div className="card p-4">Loading workforce...</div>;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Onroll vs Contractor Workforce</h4>
          <p className="text-muted small mb-0">
            Onroll: <strong>{data.onroll_count}</strong> &bull; Contractor Deployed:{' '}
            <strong>{data.contractor_count}</strong>
          </p>
        </div>
        {isHrOrAdmin && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowForm((v) => !v)}
          >
            + Add Contractor Agency
          </button>
        )}
      </div>

      {showForm && (
        <div className="card border-0 shadow-sm p-4 mb-4">
          <form onSubmit={handleCreate} className="row g-3">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Contractor Code *"
                required
                onChange={(e) => setForm({ ...form, contractor_code: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Agency Name *"
                required
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Contact Person *"
                required
                onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Phone *"
                required
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="col-12">
              <button type="submit" className="btn btn-success btn-sm">
                Save Contractor
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white fw-bold">Site Deployments</div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Contractor</th>
                <th>Site</th>
                <th>Trade</th>
                <th>Deployed</th>
                <th>Daily Rate (₹)</th>
              </tr>
            </thead>
            <tbody>
              {data.deployments.map((d) => (
                <tr key={d._id}>
                  <td>{d.contractor?.company_name}</td>
                  <td>{d.site?.name}</td>
                  <td>{d.trade}</td>
                  <td>{d.deployed_count}</td>
                  <td>₹{d.daily_billable_rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white fw-bold">Manpower Requisitions</div>
        <div className="table-responsive border-0">
          <table className="table table-sm mb-0">
            <thead>
              <tr>
                <th>Site</th>
                <th>Role / Trade</th>
                <th>Required</th>
                <th>Fulfilled</th>
                <th>Shortage</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {data.requirements.map((r) => (
                <tr key={r._id}>
                  <td>{r.site?.name}</td>
                  <td>{r.trade_or_role}</td>
                  <td>{r.required_count}</td>
                  <td>{r.fulfilled_count}</td>
                  <td>
                    <span className="badge bg-danger">{r.shortage}</span>
                  </td>
                  <td>{r.priority}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
