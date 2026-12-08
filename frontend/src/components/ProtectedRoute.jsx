import { Navigate } from 'react-router-dom';
import { useAuth, getHomePathByRole } from '../context/AuthContext';
import { LoadingSkeleton } from './LoadingSkeleton';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathByRole(user.role)} replace />;
  }

  return children;
}
