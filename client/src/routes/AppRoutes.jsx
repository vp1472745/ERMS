import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import ProtectedRoute from '../components/guards/ProtectedRoute';
import DashboardLayout from '../components/layout/DashboardLayout';

import LoginPage from '../features/auth/pages/LoginPage';

import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage';
import TeamManagementPage from '../features/admin/pages/TeamManagementPage';
import AssignmentsPage from '../features/admin/pages/AssignmentsPage';
import SubmissionsReviewPage from '../features/admin/pages/SubmissionsReviewPage';
import ProductCataloguePage from '../features/admin/pages/ProductCataloguePage';
import ShortlistPage from '../features/admin/pages/ShortlistPage';
import TeamChatPage from '../features/admin/pages/TeamChatPage';
import ReportsPage from '../features/admin/pages/ReportsPage';
import CategoriesPage from '../features/admin/pages/CategoriesPage';

import MemberDashboardPage from '../features/member/pages/MemberDashboardPage';
import MyAssignmentsPage from '../features/member/pages/MyAssignmentsPage';
import ResearchEntryPage from '../features/member/pages/ResearchEntryPage';
import MySubmissionsPage from '../features/member/pages/MySubmissionsPage';
import AdminChatPage from '../features/member/pages/AdminChatPage';
import NotificationsPage from '../features/member/pages/NotificationsPage';
import ProfilePage from '../features/member/pages/ProfilePage';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === ROLES.ADMIN ? '/admin/dashboard' : '/member/dashboard'}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="team" element={<TeamManagementPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="submissions" element={<SubmissionsReviewPage />} />
        <Route path="catalogue" element={<ProductCataloguePage />} />
        <Route path="shortlist" element={<ShortlistPage />} />
        <Route path="chat" element={<TeamChatPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
      </Route>

      {/* Team Member Routes */}
      <Route
        path="/member"
        element={
          <ProtectedRoute allowedRoles={[ROLES.TEAM_MEMBER]}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<MemberDashboardPage />} />
        <Route path="assignments" element={<MyAssignmentsPage />} />
        <Route path="research-entry" element={<ResearchEntryPage />} />
        <Route path="submissions" element={<MySubmissionsPage />} />
        <Route path="chat" element={<AdminChatPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}

export default AppRoutes;

