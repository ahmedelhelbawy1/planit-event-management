import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import SignupForm from './components/SignupForm';
import LoginForm from './components/LoginForm';
import AdminPage from './components/AdminPage';
import EventsDashboard from './components/EventsDashboard';
import UserDashboard from './components/UserDashboard';
import ProfessorDashboard from './components/ProfessorDashboard';
import CertificateManagement from './components/CertificateManagement';
import VendorDashboard from './components/VendorDashboard';
import VendorPolls from './components/VendorPolls';
import VendorPollManagement from './components/VendorPollManagement';
import NotificationsBell from './components/NotificationsBell';
import NotificationsPage from './components/NotificationsPage';
import VisitPage from './components/VisitPage';
import PlatformBoothApplication from './components/PlatformBoothApplication';
import VendorLoyaltyApplication from './components/VendorLoyaltyApplication';
import VendorLoyaltyApplications from './components/VendorLoyaltyApplications';
import MyRegistrations from './components/MyRegistrations';
import EmailVerification from './components/EmailVerification';
import Favorites from './components/Favorites';
import LoyaltyPartners from './components/LoyaltyPartners';
import PartnersAdmin from './components/PartnersAdmin';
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
                  <NotificationsBell user={user} />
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
                  {user.userType === 'Professor' && (
                    <>
                      <Link to="/dashboard" className="nav-link">
                        Dashboard
                      </Link>
                      <Link to="/workshops" className="nav-link">
                        My Workshops
                      </Link>
                      <Link to="/certificates" className="nav-link">
                        Certificates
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
                      {user.userType === 'TeacherAssistant' && (
                        <Link to="/certificates" className="nav-link">
                          Certificates
                        </Link>
                      )}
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
                      <Link to="/loyalty/apply" className="nav-link">Loyalty Apply</Link>
                      <Link to="/loyalty/my-applications" className="nav-link">My Applications</Link>
                    </>
                  )}
                  {/* Favorites link for students/staff/TAs/professors */}
                  {(user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
                    <>
                      <Link to="/favorites" className="nav-link">Favorites</Link>
                      <Link to="/vendor-polls" className="nav-link">Vendor Polls</Link>
                    </>
                  )}
                  {/* Loyalty partners link for all authenticated user roles */}
                  {(user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor' || user.userType === 'EventsOffice' || user.userType === 'Admin') && (
                    <Link to="/partners" className="nav-link">GUC Loyalty</Link>
                  )}
                  {(user.userType === 'EventsOffice' || user.userType === 'Admin') && (
                    <>
                      <Link to="/notifications" className="nav-link">Notifications</Link>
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
          <Route path="/vendor-polls" element={
            user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') ? 
            <VendorPolls /> : 
            <Navigate to="/login" />
          } />
          <Route path="/vendor-polls/manage" element={
            user && user.userType === 'EventsOffice' ? 
            <VendorPollManagement /> : 
            <Navigate to="/login" />
          } />
          <Route path="/workshops" element={
            user && user.userType === 'Professor' ? 
            <ProfessorDashboard user={user} /> : 
            <Navigate to="/login" />
          } />
          <Route path="/certificates" element={
            user && (user.userType === 'Professor' || user.userType === 'TeacherAssistant') ? 
            <CertificateManagement /> : 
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
          <Route path="/loyalty/apply" element={
            user && user.userType === 'Vendor' ?
            <VendorLoyaltyApplication /> :
            <Navigate to="/login" />
          } />
          <Route path="/loyalty/my-applications" element={
            user && user.userType === 'Vendor' ?
            <VendorLoyaltyApplications /> :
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
          <Route path="/favorites" element={user ? <Favorites /> : <Navigate to="/login" />} />
          <Route path="/partners" element={user ? <LoyaltyPartners /> : <Navigate to="/login" />} />
          <Route path="/partners/manage" element={user && (user.userType === 'EventsOffice' || user.userType === 'Admin') ? <PartnersAdmin /> : <Navigate to="/login" />} />
          <Route path="/notifications" element={user && (user.userType === 'EventsOffice' || user.userType === 'Admin') ? <NotificationsPage user={user} /> : <Navigate to="/login" />} />
          <Route path="/visit" element={<VisitPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
