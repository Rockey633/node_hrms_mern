import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function OrganizationPage() {
  const { isHrOrAdmin, addAlert } = useAuth();
  const [org, setOrg] = useState({
    branches: [],
    departments: [],
    designations: [],
    sites: [],
    shifts: [],
    holidays: [],
    workflows: [],
  });
  const [modalType, setModalType] = useState('');
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    const data = await apiRequest('/api/organization');
    setOrg(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/organization/${modalType}`, {
        method: 'POST',
        body: form,
      });
      addAlert('Organization record created!', 'success');
      setModalType('');
      setForm({});
      load();
    } catch (err) {
      addAlert(err.message, 'error');
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Organization Masters &amp; Shift Policies</h4>
          <p className="text-muted small mb-0">
            Branches, Departments, Designations, Project Sites, Shifts &amp; Holiday Calendar
          </p>
        </div>
        {isHrOrAdmin && (
          <div className="d-flex flex-wrap gap-2">
            {[
              ['branches', '+ Branch'],
              ['departments', '+ Department'],
              ['designations', '+ Designation'],
              ['sites', '+ Site'],
              ['shifts', '+ Shift'],
            ].map(([ep, lbl]) => (
              <button
                key={ep}
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => {
                  setModalType(ep);
                  setForm({});
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {modalType && (
        <div className="card border-0 shadow-sm p-4 mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0 text-uppercase">Add {modalType}</h6>
            <button
              type="button"
              className="btn-close"
              onClick={() => setModalType('')}
            />
          </div>
          <form onSubmit={handleCreate} className="row g-3">
            {modalType === 'sites' ? (
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Site Code *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  onChange={(e) => setForm({ ...form, site_code: e.target.value })}
                />
              </div>
            ) : (
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Code *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                />
              </div>
            )}
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Name *</label>
              <input
                type="text"
                className="form-control"
                required
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            {modalType === 'shifts' && (
              <>
                <div className="col-md-2">
                  <label className="form-label small fw-semibold">Start Time *</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                  />
                </div>
                <div className="col-md-2">
                  <label className="form-label small fw-semibold">End Time *</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                  />
                </div>
              </>
            )}
            {modalType === 'branches' && (
              <div className="col-md-4">
                <label className="form-label small fw-semibold">State</label>
                <input
                  type="text"
                  className="form-control"
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
            )}
            <div className="col-12">
              <button type="submit" className="btn btn-primary btn-sm">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-bold">
              Branches ({org.branches.length})
            </div>
            <div className="table-responsive border-0">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {org.branches.map((b) => (
                    <tr key={b._id}>
                      <td>{b.code}</td>
                      <td>{b.name}</td>
                      <td>{b.state || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-bold">
              Departments ({org.departments.length})
            </div>
            <div className="table-responsive border-0">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Cost Centre</th>
                  </tr>
                </thead>
                <tbody>
                  {org.departments.map((d) => (
                    <tr key={d._id}>
                      <td>{d.code}</td>
                      <td>{d.name}</td>
                      <td>{d.cost_centre || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-bold">
              Project Sites ({org.sites.length})
            </div>
            <div className="table-responsive border-0">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Site Name</th>
                    <th>Client</th>
                  </tr>
                </thead>
                <tbody>
                  {org.sites.map((s) => (
                    <tr key={s._id}>
                      <td>{s.site_code}</td>
                      <td>{s.name}</td>
                      <td>{s.client || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-bold">
              Shift Policies ({org.shifts.length})
            </div>
            <div className="table-responsive border-0">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Shift</th>
                    <th>Timing</th>
                    <th>Grace</th>
                  </tr>
                </thead>
                <tbody>
                  {org.shifts.map((sh) => (
                    <tr key={sh._id}>
                      <td>{sh.code}</td>
                      <td>{sh.name}</td>
                      <td>
                        {sh.start_time} - {sh.end_time}
                      </td>
                      <td>{sh.grace_minutes}m</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-bold">
              Holiday Calendar ({org.holidays.length})
            </div>
            <div className="table-responsive border-0">
              <table className="table table-sm mb-0">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Holiday</th>
                    <th>Type</th>
                    <th>Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {org.holidays.map((h) => (
                    <tr key={h._id}>
                      <td>{h.holiday_date}</td>
                      <td>{h.name}</td>
                      <td>{h.holiday_type}</td>
                      <td>{h.is_paid ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
