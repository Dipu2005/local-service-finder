import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import CustomerDashboard from './pages/CustomerDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Services from './pages/Services';
import Bookings from './pages/Bookings';
import Emergency from './pages/Emergency';
import Profile from './pages/Profile';
import ProviderServices from './pages/ProviderServices';
import AdminApprovals from './pages/AdminApprovals';
import BookService from './pages/BookService';
import ProviderRequests from './pages/ProviderRequests';
import ProviderEarnings from './pages/ProviderEarnings';
import ProviderVerification from './pages/ProviderVerification';
import AdminVerifications from './pages/AdminVerifications'; // Add this import

// Role-based dashboard mapping
const RoleBasedDashboard = () => {
  const { user } = useAuth();
  
  switch(user?.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'provider':
      return <ProviderDashboard />;
    default:
      return <CustomerDashboard />;
  }
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<RoleBasedDashboard />} />
              <Route path="services" element={<Services />} />
              <Route path="services/:serviceId" element={<BookService />} />
              <Route path="bookings" element={<Bookings />} />
              <Route path="emergency" element={<Emergency />} />
              <Route path="profile" element={<Profile />} />
              
              {/* Provider Routes */}
              <Route path="provider/services" element={<ProviderServices />} />
              <Route path="provider/requests" element={<ProviderRequests />} />
              <Route path="provider/earnings" element={<ProviderEarnings />} />
              <Route path="provider/verification" element={<ProviderVerification />} />
              
              {/* Admin Routes */}
              <Route path="admin/approvals" element={<AdminApprovals />} />
              <Route path="admin/verifications" element={<AdminVerifications />} />
              {/* Add more admin routes here as needed */}
              {/* <Route path="admin/users" element={<AdminUsers />} /> */}
              {/* <Route path="admin/providers" element={<AdminProviders />} /> */}
              {/* <Route path="admin/analytics" element={<AdminAnalytics />} /> */}
            </Route>
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;