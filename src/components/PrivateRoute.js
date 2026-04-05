import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getDashboardRouteForRole, normalizeRole } from '../utils/roleRouting';

const PrivateRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useContext(AuthContext);

  // Wait for auth state hydration from localStorage on hard refresh.
  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const currentRole = normalizeRole(user?.role);
    const normalizedAllowed = allowedRoles.map((role) => normalizeRole(role));
    if (!normalizedAllowed.includes(currentRole)) {
      return <Navigate to={getDashboardRouteForRole(currentRole)} replace />;
    }
  }

  return children;
};

export default PrivateRoute;
