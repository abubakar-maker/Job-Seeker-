import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/Home';
import AuthPage from './pages/AuthPage';
import EmployerDashboard from './pages/employerDashboared/EmployerDash';
import EmployerListing from './pages/employerDashboared/EmployerListing';
import EmployerApplications from './pages/employerDashboared/components/EmployerApplications';
import EmployerChat from './pages/employerDashboared/EmployerChat';
import JobSeekerDashboard from './pages/jobseekerDashboared/JobSeekerDashboard';
import JobSeekerApplications from './pages/jobseekerDashboared/JobSeekerApplications';
import JobSeekerChat from './pages/jobseekerDashboared/JobSeekerChat';
import JobsPage from './pages/JobsPage';
import ProfilePage from './pages/Profile';
import PublicProfile from './pages/PublicProfile';

// If logged in, bounce away from /auth back to home
function AuthRoute() {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return <AuthPage />;
}

// Guard: must be logged in, and optionally must match role
function Protected({ children, allowedRole }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth" replace />;
  if (allowedRole && user.role !== allowedRole) return <Navigate to="/" replace />;
  return children;
}

// ⚠️ NO <BrowserRouter> here — it already lives in main.jsx
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/"                   element={<HomePage />} />
        <Route path="/auth"               element={<AuthRoute />} />
        <Route path="/jobs" element={<Protected allowedRole="job_seeker"><JobsPage /></Protected>} />
        <Route path="/jobseeker/dashboard" element={<Protected allowedRole="job_seeker"><JobSeekerDashboard /></Protected>}>
          <Route index element={<Navigate to="jobs" replace />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="applications" element={<JobSeekerApplications />} />
          <Route path="chats" element={<JobSeekerChat />} />
        </Route>
        <Route path="/employer/dashboard" element={<Protected allowedRole="employer"><EmployerDashboard /></Protected>}>
          <Route index element={<Navigate to="listings" replace />} />
          <Route path="listings" element={<EmployerListing />} />
          <Route path="applications" element={<EmployerApplications />} />
          <Route path="chats" element={<EmployerChat />} />
        </Route>
        <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/settings" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/public-profile/:userId" element={<Protected><PublicProfile /></Protected>} />
        <Route path="*"                   element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}