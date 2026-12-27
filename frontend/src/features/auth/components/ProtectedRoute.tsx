import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const { state } = useAuth();
  const location = useLocation();
  return state.status === 'authenticated' ? <Outlet /> :
    <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />;
}
