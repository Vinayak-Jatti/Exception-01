import { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  AuthProvider,
  ForgotPasswordPage,
  LoginOtpPage,
  LoginPage,
  ProtectedRoute,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from '../features/auth/index.js';
import { InventoryPage } from '../features/inventory/index.js';
import { ShipmentDetailPage, ShipmentsPage } from '../features/shipments/index.js';
import { MapPage } from '../features/simulation/index.js';
import { Skeleton } from '../shared/ui/Skeleton.jsx';
import { Layout } from './Layout.jsx';

function PageFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login/otp" element={<LoginOtpPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<ShipmentsPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/shipments/:id" element={<ShipmentDetailPage />} />
              <Route path="/simulation" element={<MapPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
