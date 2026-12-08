import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, getHomePathByRole } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfileSettings from './pages/ProfileSettings';
import NotFoundPage from './pages/NotFoundPage';

import PatientDashboard from './pages/patient/PatientDashboard';
import FindDoctors from './pages/patient/FindDoctors';
import DoctorProfile from './pages/patient/DoctorProfile';
import BookAppointment from './pages/patient/BookAppointment';
import MyAppointments from './pages/patient/MyAppointments';
import MyPrescriptions from './pages/patient/MyPrescriptions';
import PharmacyStore from './pages/patient/PharmacyStore';
import LabTestsPage from './pages/patient/LabTestsPage';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorQueue from './pages/doctor/DoctorQueue';
import WritePrescription from './pages/doctor/WritePrescription';
import DoctorPrescriptions from './pages/doctor/DoctorPrescriptions';
import DoctorLabs from './pages/doctor/DoctorLabs';

import PharmacistDashboard from './pages/pharmacist/PharmacistDashboard';
import InventoryPage from './pages/pharmacist/InventoryPage';
import OrdersFulfilment from './pages/pharmacist/OrdersFulfilment';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import AdminAllRecords from './pages/admin/AdminAllRecords';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? getHomePathByRole(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Patient Routes */}
              <Route
                path="/patient/dashboard"
                element={<ProtectedRoute allowedRoles={['PATIENT']}><PatientDashboard /></ProtectedRoute>}
              />
              <Route
                path="/patient/doctors"
                element={<ProtectedRoute allowedRoles={['PATIENT', 'ADMIN']}><FindDoctors /></ProtectedRoute>}
              />
              <Route
                path="/patient/doctors/:id"
                element={<ProtectedRoute allowedRoles={['PATIENT', 'ADMIN']}><DoctorProfile /></ProtectedRoute>}
              />
              <Route
                path="/patient/book/:doctorId"
                element={<ProtectedRoute allowedRoles={['PATIENT', 'ADMIN']}><BookAppointment /></ProtectedRoute>}
              />
              <Route
                path="/patient/appointments"
                element={<ProtectedRoute allowedRoles={['PATIENT']}><MyAppointments /></ProtectedRoute>}
              />
              <Route
                path="/patient/prescriptions"
                element={<ProtectedRoute allowedRoles={['PATIENT']}><MyPrescriptions /></ProtectedRoute>}
              />
              <Route
                path="/patient/pharmacy"
                element={<ProtectedRoute allowedRoles={['PATIENT']}><PharmacyStore /></ProtectedRoute>}
              />
              <Route
                path="/patient/labs"
                element={<ProtectedRoute allowedRoles={['PATIENT']}><LabTestsPage /></ProtectedRoute>}
              />

              {/* Doctor Routes */}
              <Route
                path="/doctor/dashboard"
                element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorDashboard /></ProtectedRoute>}
              />
              <Route
                path="/doctor/queue"
                element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorQueue /></ProtectedRoute>}
              />
              <Route
                path="/doctor/prescribe/:appointmentId"
                element={<ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']}><WritePrescription /></ProtectedRoute>}
              />
              <Route
                path="/doctor/prescriptions"
                element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorPrescriptions /></ProtectedRoute>}
              />
              <Route
                path="/doctor/labs"
                element={<ProtectedRoute allowedRoles={['DOCTOR']}><DoctorLabs /></ProtectedRoute>}
              />

              {/* Pharmacist & Shared Inventory Routes */}
              <Route
                path="/pharmacy/dashboard"
                element={<ProtectedRoute allowedRoles={['PHARMACIST', 'ADMIN']}><PharmacistDashboard /></ProtectedRoute>}
              />
              <Route
                path="/pharmacy/inventory"
                element={<ProtectedRoute allowedRoles={['PHARMACIST', 'ADMIN']}><InventoryPage /></ProtectedRoute>}
              />
              <Route
                path="/pharmacy/orders"
                element={<ProtectedRoute allowedRoles={['PHARMACIST', 'ADMIN']}><OrdersFulfilment /></ProtectedRoute>}
              />

              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>}
              />
              <Route
                path="/admin/users"
                element={<ProtectedRoute allowedRoles={['ADMIN']}><ManageUsers /></ProtectedRoute>}
              />
              <Route
                path="/admin/records"
                element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAllRecords /></ProtectedRoute>}
              />

              {/* Shared Profile/Settings */}
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN']}>
                    <ProfileSettings />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
