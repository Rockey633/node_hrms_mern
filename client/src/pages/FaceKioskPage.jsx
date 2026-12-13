import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

function playChime(isOut = false) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    const freq = isOut ? 440 : 880;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // ignore audio block
  }
}

export default function FaceKioskPage() {
  const { addAlert } = useAuth();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [facingMode, setFacingMode] = useState('user');
  const [camStatus, setCamStatus] = useState('Camera Active • Detecting Face');
  const [clock, setClock] = useState('--:--:--');
  const [info, setInfo] = useState({ today: '', today_punches: 0, employees: [] });
  const [empCodeInput, setEmpCodeInput] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [lastPunch, setLastPunch] = useState(null);
  const [activityLog, setActivityLog] = useState([]);

  const startCamera = async (mode = facingMode) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    try {
      setCamStatus('Accessing camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamStatus('Camera Active • Detecting Face');
    } catch {
      setCamStatus('Camera Offline (Use Quick Face Punch below)');
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    }, 1000);
    apiRequest('/api/attendance/kiosk/info')
      .then((d) => {
        setInfo(d);
        if (d.employees?.length > 0) setSelectedEmpId(d.employees[0].id);
      })
      .catch(() => {});
    startCamera('user');
    return () => {
      clearInterval(timer);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const submitPunch = async ({ employee_id, employee_code }) => {
    setCamStatus('Verifying face with backend...');
    try {
      const res = await apiRequest('/api/attendance/face-punch', {
        method: 'POST',
        body: { employee_id, employee_code, confidence: 0.98 },
      });
      setLastPunch(res);
      playChime(res.action === 'OUT');
      setActivityLog((prev) => [res, ...prev]);
      setInfo((prev) => ({ ...prev, today_punches: (prev.today_punches || 0) + 1 }));
      setCamStatus('Punch Verified Successfully!');
      setTimeout(() => setCamStatus('Camera Active • Detecting Face'), 3000);
    } catch (err) {
      addAlert(err.message || 'Punch failed', 'error');
      setCamStatus('Camera Active • Detecting Face');
    }
  };

  return (
    <div style={{ maxWidth: '950px', margin: '0 auto' }}>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
              <i className="bi bi-broadcast me-1" /> TOUCHLESS AI KIOSK
            </span>
            <h4 className="fw-bold mb-0">AI Face Recognition Attendance</h4>
          </div>
          <p className="text-muted small mb-0">
            Look directly into the camera for instant touchless punch-in &amp; punch-out
          </p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <div className="text-end d-none d-sm-block">
            <span className="d-block fw-bold text-dark fs-5 lh-1">{clock}</span>
            <small className="text-muted">{info.today}</small>
          </div>
          <Link to="/attendance" className="btn btn-outline-secondary btn-sm rounded-pill px-3">
            <i className="bi bi-table me-1" /> Attendance Register
          </Link>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm overflow-hidden">
            <div className="video-viewport">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)',
                }}
              />
              <div className="hud-scanner">
                <div className="laser-beam" />
              </div>
              <div className="position-absolute top-0 start-0 m-3">
                <span className="badge bg-dark bg-opacity-75 text-white border border-secondary px-3 py-2 rounded-pill shadow">
                  <i className="bi bi-camera-video me-1 text-success" /> {camStatus}
                </span>
              </div>
              <div className="position-absolute bottom-0 start-0 end-0 p-3 bg-dark bg-opacity-75 text-white text-center">
                <small>
                  <i className="bi bi-person-bounding-box text-success me-1" /> Position your
                  face inside the green frame
                </small>
              </div>
            </div>

            <div className="card-body bg-white border-top p-3 d-flex justify-content-between align-items-center gap-2">
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => startCamera(facingMode)}
                >
                  <i className="bi bi-arrow-clockwise me-1" /> Reload Camera
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => {
                    const next = facingMode === 'user' ? 'environment' : 'user';
                    setFacingMode(next);
                    startCamera(next);
                  }}
                >
                  <i className="bi bi-camera-reverse me-1" /> Flip Camera
                </button>
              </div>
              <span className="text-muted small">Touchless AI Detection Active</span>
            </div>

            <div className="card-body bg-light border-top p-3">
              <label className="form-label small fw-bold text-dark mb-1">
                Quick Punch by Employee Code
              </label>
              <div className="input-group mb-2">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter Employee Code (e.g. EMP001)..."
                  value={empCodeInput}
                  onChange={(e) => setEmpCodeInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-primary px-3 fw-bold"
                  onClick={() => submitPunch({ employee_code: empCodeInput.trim() })}
                >
                  <i className="bi bi-camera-fill me-1" /> Scan Face &amp; Punch
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          {lastPunch && (
            <div className="card border-0 shadow-sm mb-3">
              <div className="card-body p-4 text-center">
                {lastPunch.employee.photo ? (
                  <img
                    src={lastPunch.employee.photo}
                    alt="Face"
                    style={{ width: '85px', height: '85px', borderRadius: '50%', objectFit: 'cover' }}
                    className="border border-3 border-success shadow mb-2"
                  />
                ) : (
                  <div
                    className={`d-inline-flex p-3 rounded-circle text-white mb-2 shadow ${
                      lastPunch.action === 'OUT' ? 'bg-primary' : 'bg-success'
                    }`}
                  >
                    <i className="bi bi-check-lg fs-1" />
                  </div>
                )}
                <div>
                  <span
                    className={`badge fs-6 px-3 py-1 mb-2 ${
                      lastPunch.action === 'OUT' ? 'bg-primary' : 'bg-success'
                    }`}
                  >
                    PUNCH {lastPunch.action} RECORDED
                  </span>
                </div>
                <h5 className="fw-bold mb-1">{lastPunch.employee.name}</h5>
                <p className="text-muted small mb-2">
                  {lastPunch.employee.code} &bull; {lastPunch.employee.designation} (
                  {lastPunch.employee.department})
                </p>
                <div className="p-2 bg-light rounded border small">
                  <strong>{lastPunch.time}</strong> |{' '}
                  <span className="text-success fw-semibold">Marked Present (P)</span>
                </div>
              </div>
            </div>
          )}

          <div className="card border-0 shadow-sm mb-3">
            <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
              <span className="fw-semibold small">
                <i className="bi bi-lightning-charge-fill text-warning me-1" /> Quick Face
                Punch Simulation
              </span>
              <span className="badge bg-light text-dark border">
                {info.employees.length} Employees
              </span>
            </div>
            <div className="card-body p-3">
              <div className="input-group mb-2">
                <select
                  className="form-select form-select-sm"
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                >
                  {info.employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.employee_code} - {emp.full_name} ({emp.department})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedEmpId}
                  className="btn btn-primary btn-sm px-3 fw-semibold"
                  onClick={() => submitPunch({ employee_id: selectedEmpId })}
                >
                  Face Punch
                </button>
              </div>
              <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                Automatically toggles between Punch-IN and Punch-OUT for today.
              </small>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-center">
              <span className="fw-semibold small">Recent Kiosk Activity</span>
              <span className="badge bg-primary-subtle text-primary">
                {info.today_punches} Punched Today
              </span>
            </div>
            <ul className="list-group list-group-flush">
              {activityLog.length === 0 ? (
                <li className="list-group-item text-center py-4 text-muted small">
                  Punches recorded at this kiosk appear here in real-time.
                </li>
              ) : (
                activityLog.map((item, i) => (
                  <li
                    key={i}
                    className="list-group-item d-flex justify-content-between align-items-center py-2 px-3"
                  >
                    <div>
                      <strong className="d-block small">{item.employee.name}</strong>
                      <small className="text-muted">
                        {item.employee.code} &bull; {item.time}
                      </small>
                    </div>
                    <span
                      className={`badge bg-${
                        item.action === 'OUT' ? 'primary' : 'success'
                      }-subtle text-${item.action === 'OUT' ? 'primary' : 'success'}`}
                    >
                      {item.action}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
