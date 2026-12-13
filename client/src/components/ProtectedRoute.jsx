import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowRoles = null }) {
  const { loading, isAuthenticated, user, isSuper, addAlert } = useAuth();

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center p-5">
        <div className="spinner-border text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowRoles && !isSuper && !allowRoles.includes(user.role)) {
    addAlert(
      `Access Denied: Your role '${user.role_display}' does not have permission to access that section.`,
      'error'
    );
    return <Navigate to="/" replace />;
  }

  return children;
}
