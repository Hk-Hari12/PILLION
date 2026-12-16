import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { refreshAccessToken, shouldRetryQuery } from './lib/api';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { ToastContainer } from './components/ui/ToastContainer';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AboutPage } from './pages/AboutPage';
import { DashboardPage } from './pages/DashboardPage';
import { FindRidesPage } from './pages/FindRidesPage';
import { RideDetailsPage } from './pages/RideDetailsPage';
import { PublishRidePage } from './pages/PublishRidePage';
import { MyRidesPage } from './pages/MyRidesPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingRequestsPage } from './pages/BookingRequestsPage';
import { ProfilePage } from './pages/ProfilePage';
import { VehiclesPage } from './pages/VehiclesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminRidesPage } from './pages/AdminRidesPage';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { DriverProfilePage } from './pages/DriverProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: shouldRetryQuery,
    },
  },
});

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, initialized } = useAuthStore();
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-[#0B1620]">
        <p className="text-sm font-medium text-slate-500">Loading PILLION...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}

function AppBootstrap({ children }: { children: ReactNode }) {
  const initTheme = useThemeStore((s) => s.initTheme);
  const setInitialized = useAuthStore((s) => s.setInitialized);

  useEffect(() => {
    initTheme();
    let active = true;

    refreshAccessToken().finally(() => {
      if (active) {
        setInitialized(true);
      }
    });

    return () => {
      active = false;
    };
  }, [initTheme, setInitialized]);

  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppBootstrap>
          <Routes>
            {/* Public pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/find-rides" element={<FindRidesPage />} />
            <Route path="/rides/:id" element={<RideDetailsPage />} />
            <Route path="/drivers/:id" element={<DriverProfilePage />} />

            {/* Authenticated user pages */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/publish-ride"
              element={
                <ProtectedRoute>
                  <PublishRidePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rides/:id/edit"
              element={
                <ProtectedRoute>
                  <PublishRidePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-rides"
              element={
                <ProtectedRoute>
                  <MyRidesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-bookings"
              element={
                <ProtectedRoute>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/booking-requests"
              element={
                <ProtectedRoute>
                  <BookingRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vehicles"
              element={
                <ProtectedRoute>
                  <VehiclesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reviews"
              element={
                <ProtectedRoute>
                  <ReviewsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin pages */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/rides"
              element={
                <ProtectedRoute>
                  <AdminRidesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute>
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <ToastContainer />
        </AppBootstrap>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
