import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  ['EMPLOYEE', 'Employee (Self-Service)'],
  ['HR_MANAGER', 'HR Manager'],
  ['SITE_SUPERVISOR', 'Site Supervisor'],
  ['PAYROLL_MAKER', 'Payroll Maker'],
  ['PAYROLL_APPROVER', 'Payroll Approver'],
  ['AUDITOR', 'Auditor'],
  ['COMPANY_ADMIN', 'Company Admin'],
];

function computeCompanyCode(rawName) {
  const raw = rawName.trim();
  if (!raw) return '';
  const words = raw
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let prefix = '';
  if (words.length >= 2) {
    prefix = words
      .map((w) => w[0].toUpperCase())
      .join('')
      .slice(0, 4);
  } else if (words.length === 1) {
    prefix = words[0].toUpperCase().slice(0, 4);
  }
  if (!prefix) prefix = 'COMP';

  const norm = raw.toLowerCase().replace(/\s+/g, ' ');
  let hash = 0;
  for (let i = 0; i < norm.length; i += 1) {
    hash = (hash * 31 + norm.charCodeAt(i)) % 9000;
  }
  return `${prefix}-${String(1000 + Math.abs(hash))}`;
}

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [form, setForm] = useState({
    role: 'EMPLOYEE',
    company_name: '',
    username: '',
    company_code: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    face_image_data: '',
  });
  const [camActive, setCamActive] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setCamActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      alert("Camera access blocked or unavailable. Use 'Upload Photo' instead.");
    }
  };

  const captureFace = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth || 400;
    canvas.height = video.videoHeight || 400;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setForm((prev) => ({ ...prev, face_image_data: dataUrl }));
    stopCamera();
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm((prev) => ({ ...prev, face_image_data: ev.target.result }));
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await register(form);
      stopCamera();
      navigate('/login', {
        state: { registered_username: res.registered_username },
      });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-gradient-bg">
      <div
        className="bg-white rounded-4 shadow-lg p-4 p-sm-5"
        style={{ width: '100%', maxWidth: '540px' }}
      >
        <div className="text-center mb-3">
          <div className="d-inline-flex p-3 rounded-circle bg-primary-subtle text-primary mb-2">
            <i className="bi bi-person-plus-fill fs-2" />
          </div>
          <h3 className="fw-bold text-dark mb-1">Create System Account</h3>
          <p className="text-muted small mb-0">
            HRAM Professional &bull; User Self-Registration
          </p>
        </div>

        <div className="alert alert-warning border-0 bg-warning-subtle text-dark small py-2 px-3 mb-3 d-flex align-items-center gap-2">
          <i className="bi bi-shield-lock-fill fs-5 text-warning flex-shrink-0" />
          <div>
            <strong>Admin Approval Required:</strong> Your account will be created in a pending
            state until an administrator approves and activates your profile.
          </div>
        </div>

        {error && <div className="alert alert-danger small py-2">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">
              Desired Role *
            </label>
            <select
              className="form-select"
              required
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {ROLES.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">
              Company Name *
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="Enter your company name"
              required
              value={form.company_name}
              onChange={(e) =>
                setForm({
                  ...form,
                  company_name: e.target.value,
                  company_code: computeCompanyCode(e.target.value),
                })
              }
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">Username *</label>
            <input
              type="text"
              className="form-control"
              placeholder="Choose a unique username"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-secondary">
              Company Code *{' '}
              <span className="badge bg-primary-subtle text-primary ms-1">
                Auto-Generated
              </span>
            </label>
            <input
              type="text"
              className="form-control bg-light fw-semibold"
              readOnly
              required
              value={form.company_code}
              placeholder="Auto-generated from Company Name"
            />
          </div>

          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">
                First Name *
              </label>
              <input
                type="text"
                className="form-control"
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">
                Last Name *
              </label>
              <input
                type="text"
                className="form-control"
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">
                Official Email *
              </label>
              <input
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">
                Mobile Number *
              </label>
              <input
                type="tel"
                className="form-control"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">Password *</label>
              <input
                type="password"
                className="form-control"
                placeholder="Min. 6 characters"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label small fw-semibold text-secondary">
                Confirm Password *
              </label>
              <input
                type="password"
                className="form-control"
                placeholder="Repeat password"
                required
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              />
            </div>
          </div>

          <div className="card bg-light border mb-4 overflow-hidden">
            <div className="card-body p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small fw-bold text-dark">
                  <i className="bi bi-camera-fill text-primary me-1" /> Face Biometric
                  Enrollment
                </span>
                <span
                  className={`badge ${
                    form.face_image_data ? 'bg-success' : 'bg-secondary'
                  }`}
                >
                  {form.face_image_data ? 'Face Enrolled' : 'Optional / Recommended'}
                </span>
              </div>

              <div
                className="position-relative bg-dark rounded d-flex align-items-center justify-content-center text-center overflow-hidden mb-2"
                style={{ minHeight: '180px' }}
              >
                {camActive ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        height: '180px',
                        objectFit: 'cover',
                        transform: 'scaleX(-1)',
                      }}
                    />
                    <div
                      className="position-absolute rounded-circle border border-2 border-success border-opacity-75"
                      style={{ width: '120px', height: '120px', pointerEvents: 'none' }}
                    />
                  </>
                ) : form.face_image_data ? (
                  <img
                    src={form.face_image_data}
                    alt="Captured Face Preview"
                    style={{ width: '130px', height: '130px', borderRadius: '50%', objectFit: 'cover' }}
                    className="border border-3 border-success shadow"
                  />
                ) : (
                  <div className="p-3 text-white">
                    <i className="bi bi-person-bounding-box fs-1 text-primary d-block mb-1" />
                    <span className="d-block small fw-semibold">
                      Enroll Your Face for Kiosk Attendance
                    </span>
                    <small className="text-white-50" style={{ fontSize: '0.72rem' }}>
                      Start camera to scan face, or upload a clear selfie photo.
                    </small>
                  </div>
                )}
              </div>

              <canvas ref={canvasRef} style={{ display: 'none' }} />

              <div className="d-flex flex-wrap gap-2">
                {!camActive && !form.face_image_data && (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm flex-fill"
                    onClick={startCamera}
                  >
                    <i className="bi bi-camera-video me-1" /> Open Camera
                  </button>
                )}
                {camActive && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm flex-fill"
                    onClick={captureFace}
                  >
                    <i className="bi bi-camera-fill me-1" /> Capture Face Scan
                  </button>
                )}
                {form.face_image_data && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, face_image_data: '' }));
                      startCamera();
                    }}
                  >
                    <i className="bi bi-arrow-repeat me-1" /> Retake
                  </button>
                )}
                <label
                  className="btn btn-outline-secondary btn-sm flex-fill mb-0 text-center"
                  style={{ cursor: 'pointer' }}
                >
                  <i className="bi bi-upload me-1" /> Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handlePhotoUpload}
                  />
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-100 rounded-pill mb-3 shadow-sm"
          >
            {submitting ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <div className="text-center pt-2 border-top">
          <span className="text-muted small">Already have an account?</span>
          <Link to="/login" className="fw-bold text-primary text-decoration-none ms-1">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
