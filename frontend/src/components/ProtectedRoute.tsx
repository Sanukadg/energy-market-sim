import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import Layout from '../components/Layout';

export default function ProtectedRoute({ role }: { role?: 'NSO_ADMIN' | 'PLANT_OPERATOR' }) {
  const { token, role: userRole } = useAuthStore();

  if (!token) return <Navigate to="/login" replace />;
  if (role && userRole !== role) {
    return <Navigate to={userRole === 'NSO_ADMIN' ? '/nso/dashboard' : '/plant/dashboard'} replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
