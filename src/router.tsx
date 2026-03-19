import { createBrowserRouter, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';

import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

import Landing from './pages/Landing/Landing';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import Onboarding from './pages/Onboarding/Onboarding';
import Dashboard from './pages/Dashboard/Dashboard';
import CalendarPage from './pages/Dashboard/CalendarPage';
import ComposePage from './pages/Dashboard/ComposePage';
import AnalyticsPage from './pages/Dashboard/AnalyticsPage';
import SettingsPage from './pages/Dashboard/SettingsPage';
import MediaLibraryPage from './pages/Dashboard/MediaLibraryPage';
import WorkspacePage from './pages/Dashboard/WorkspacePage';
import NotFound from './pages/NotFound';

function RootLayout() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <Outlet />
      </WorkspaceProvider>
    </AuthProvider>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Public routes
      {
        path: '/',
        element: <Landing />,
      },

      // Auth routes (shared layout)
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <Login /> },
          { path: 'register', element: <Register /> },
          { path: 'forgot-password', element: <ForgotPassword /> },
        ],
      },

      // Onboarding (standalone)
      {
        path: 'onboarding',
        element: <Onboarding />,
      },

      // Dashboard routes (shared layout with sidebar)
      {
        path: 'dashboard',
        element: <DashboardLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'compose', element: <ComposePage /> },
          { path: 'analytics', element: <AnalyticsPage /> },
          { path: 'media', element: <MediaLibraryPage /> },
          { path: 'workspace', element: <WorkspacePage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },

      // Catch-all
      {
        path: '*',
        element: <NotFound />,
      },
    ],
  },
]);
