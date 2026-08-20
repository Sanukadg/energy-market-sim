import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import NsoDashboard from './pages/NsoDashboard';
import PublishSchedulePage from './pages/PublishSchedulePage';
import ViewAllBidsPage from './pages/ViewAllBidsPage';
import RunClearingPage from './pages/RunClearingPage';
import PlantDashboard from './pages/PlantDashboard';
import SubmitBidPage from './pages/SubmitBidPage';
import ViewResultsPage from './pages/ViewResultsPage';
import DailyReportPage from './pages/DailyReportPage';
import MonthlyReportPage from './pages/MonthlyReportPage';
import AiChatPage from './pages/AiChatPage';
import UserManagementPage from './pages/UserManagementPage';
import PlantDetailPage from './pages/PlantDetailPage';
import PlantSettingsPage from './pages/PlantSettingsPage';
import SimulationDashboardPage from './pages/SimulationDashboardPage';
import NsoDailyReportPage from './pages/NsoDailyReportPage';

function AppRoutes() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const { token, role } = useAuthStore();

  useEffect(() => { hydrate(); }, [hydrate]);

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to={role === 'NSO_ADMIN' ? '/nso/dashboard' : '/plant/dashboard'} /> : <LoginPage />} />

      <Route element={<ProtectedRoute role="NSO_ADMIN" />}>
        <Route path="/simulation" element={<SimulationDashboardPage />} />
        <Route path="/nso/dashboard" element={<NsoDashboard />} />
        <Route path="/nso/users" element={<UserManagementPage />} />
        <Route path="/nso/plants/:id" element={<PlantDetailPage />} />
        <Route path="/nso/schedule/new" element={<PublishSchedulePage />} />
        <Route path="/nso/bids/:date" element={<ViewAllBidsPage />} />
        <Route path="/nso/clearing/:date" element={<RunClearingPage />} />
        <Route path="/nso/reports/daily" element={<NsoDailyReportPage />} />
        <Route path="/nso/reports/monthly" element={<MonthlyReportPage />} />
      </Route>

      <Route element={<ProtectedRoute role="PLANT_OPERATOR" />}>
        <Route path="/plant/dashboard" element={<PlantDashboard />} />
        <Route path="/plant/settings" element={<PlantSettingsPage />} />
        <Route path="/plant/bid/:date" element={<SubmitBidPage />} />
        <Route path="/plant/results/:date" element={<ViewResultsPage />} />
        <Route path="/plant/reports/daily" element={<DailyReportPage />} />
        <Route path="/plant/reports/monthly" element={<MonthlyReportPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/ai/chat" element={<AiChatPage />} />
      </Route>

      <Route path="/" element={<Navigate to={token ? (role === 'NSO_ADMIN' ? '/nso/dashboard' : '/plant/dashboard') : '/login'} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
