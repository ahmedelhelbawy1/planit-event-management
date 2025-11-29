import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SignupForm from './components/SignupForm';
import LoginForm from './components/LoginForm';
import AdminPage from './components/AdminPage';
import EventsDashboard from './components/EventsDashboard';
import UserDashboard from './components/UserDashboard';
import ProfessorDashboard from './components/ProfessorDashboard';
import VendorDashboard from './components/VendorDashboard';
import PlatformBoothApplication from './components/PlatformBoothApplication';
import MyRegistrations from './components/MyRegistrations';
import EmailVerification from './components/EmailVerification';
import PaymentSuccess from './components/PaymentSuccess';
import PaymentCancel from './components/PaymentCancel';
import LandingPage from './components/LandingPage';
import AppLayout from './components/layout/AppLayout';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route element={<AppLayout user={user} onLogout={handleLogout} />}>
          <Route 
            path="/" 
            element={<LandingPage isLoggedIn={Boolean(user)} userType={user?.userType} />} 
          />
          <Route path="/signup" element={<SignupForm />} />
          <Route path="/login" element={<LoginForm onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/admin" element={
            user && user.userType === 'Admin' ? 
            <AdminPage /> : 
            <Navigate to="/login" />
          } />
          <Route path="/events" element={
            user && user.userType === 'EventsOffice' ? 
            <EventsDashboard user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/workshops" element={
            user && user.userType === 'Professor' ? 
            <ProfessorDashboard user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/vendor" element={
            user && user.userType === 'Vendor' ? 
            <VendorDashboard user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/platform-booth" element={
            user && user.userType === 'Vendor' ? 
            <PlatformBoothApplication user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/dashboard" element={
            user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') ? 
            <UserDashboard user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/my-registrations" element={
            user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') ? 
            <MyRegistrations /> : 
            <Navigate to="/login" />
          } />
          <Route path="/payment-success" element={
            user ? <PaymentSuccess /> : <Navigate to="/login" />
          } />
          <Route path="/payment-cancel" element={
            user ? <PaymentCancel /> : <Navigate to="/login" />
          } />
          <Route path="/verify-email/:token" element={<EmailVerification />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
