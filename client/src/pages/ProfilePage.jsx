import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="card border-0 shadow-sm p-4" style={{ maxWidth: '640px' }}>
      <div className="d-flex align-items-center gap-3 mb-4">
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.username}
            style={{ width: '72px', height: '72px', borderRadius: '50%', objectFit: 'cover' }}
            className="border border-2 border-primary"
          />
        ) : (
          <div className="p-3 rounded-circle bg-primary-subtle text-primary">
            <i className="bi bi-person-circle fs-1" />
          </div>
        )}
        <div>
          <h4 className="fw-bold mb-0">{user.full_name}</h4>
          <span className="badge bg-primary">{user.role_display}</span>
          <div className="text-muted small mt-1">@{user.username}</div>
        </div>
      </div>

      <div className="row g-3 small">
        <div className="col-sm-6">
          <div className="text-muted">Email</div>
          <div className="fw-semibold">{user.email || '-'}</div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Phone</div>
          <div className="fw-semibold">{user.phone || '-'}</div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Company</div>
          <div className="fw-semibold">
            {user.company ? `${user.company.display_name} (${user.company.code})` : 'Global'}
          </div>
        </div>
        <div className="col-sm-6">
          <div className="text-muted">Linked Employee Code</div>
          <div className="fw-semibold">{user.employee?.employee_code || 'Not linked'}</div>
        </div>
      </div>
    </div>
  );
}
