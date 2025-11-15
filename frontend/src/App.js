import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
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
      <div className="App">
        <nav className="navbar">
          <div className="nav-container">
            <Link to="/" className="nav-logo">
              Planit
            </Link>
            <div className="nav-menu">
              {!user ? (
                <>
                  <Link to="/" className="nav-link">
                    Sign Up
                  </Link>
                  <Link to="/login" className="nav-link">
                    Login
                  </Link>
                </>
              ) : (
                <>
                  <span className="user-welcome">
                    Welcome, {user.firstName || user.companyName || user.username}
                  </span>
                  {user.userType === 'Admin' && (
                    <Link to="/admin" className="nav-link">
                      Dashboard
                    </Link>
                  )}
                  {user.userType === 'EventsOffice' && (
                    <Link to="/events" className="nav-link">
                      Dashboard
                    </Link>
                  )}
                  {(user.userType === 'Professor' || user.userType === 'TeacherAssistant') && (
                    <>
                      <Link to="/dashboard" className="nav-link">
                        Dashboard
                      </Link>
                      <Link to="/workshops" className="nav-link">
                        My Workshops
                      </Link>
                      <Link to="/my-registrations" className="nav-link">
                        My Registrations
                      </Link>
                    </>
                  )}
                  {(user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant') && (
                    <>
                      <Link to="/dashboard" className="nav-link">
                        Dashboard
                      </Link>
                      <Link to="/my-registrations" className="nav-link">
                        My Registrations
                      </Link>
                    </>
                  )}
                  {user.userType === 'Vendor' && (
                    <>
                      <Link to="/vendor" className="nav-link">
                        Dashboard
                      </Link>
                      <Link to="/platform-booth" className="nav-link">
                        Platform Booth
                      </Link>
                    </>
                  )}
                  <button onClick={handleLogout} className="logout-btn">
                    Logout
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<SignupForm />} />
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
            user && (user.userType === 'Professor' || user.userType === 'TeacherAssistant') ? 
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
          <Route path="/verify-email/:token" element={<EmailVerification />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
