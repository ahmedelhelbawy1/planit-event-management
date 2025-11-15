import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './VendorDashboard.css';

const VendorDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('upcoming-bazaars');
  const [bazaars, setBazaars] = useState([]);
  const [myApplications, setMyApplications] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [applyingTo, setApplyingTo] = useState(null);
  const [applicationData, setApplicationData] = useState({
    attendees: [{ name: '', email: '' }],
    boothSize: '2x2'
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Load upcoming bazaars
      const bazaarsResponse = await eventAPI.getBazaars(token);
      const now = new Date();
      const upcomingBazaars = bazaarsResponse.data.bazaars.filter(b => new Date(b.endDateTime) >= now);
      setBazaars(upcomingBazaars);

      // Load my applications
      const appsResponse = await eventAPI.getMyBazaarApplications(token);
      setMyApplications(appsResponse.data);
    } catch (error) {
      console.error('Error loading data:', error);
      showMessage('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleApplyClick = (bazaar) => {
    // Check if already applied
    const hasApplied = myApplications.upcoming.some(app => app._id === bazaar._id) ||
                      myApplications.past.some(app => app._id === bazaar._id);
    
    if (hasApplied) {
      showMessage('error', 'You have already applied to this bazaar');
      return;
    }

    setApplyingTo(bazaar);
    setApplicationData({
      attendees: [{ name: '', email: '' }],
      boothSize: '2x2'
    });
  };

  const handleAddAttendee = () => {
    if (applicationData.attendees.length < 5) {
      setApplicationData({
        ...applicationData,
        attendees: [...applicationData.attendees, { name: '', email: '' }]
      });
    }
  };

  const handleRemoveAttendee = (index) => {
    if (applicationData.attendees.length > 1) {
      const newAttendees = applicationData.attendees.filter((_, i) => i !== index);
      setApplicationData({ ...applicationData, attendees: newAttendees });
    }
  };

  const handleAttendeeChange = (index, field, value) => {
    const newAttendees = [...applicationData.attendees];
    newAttendees[index][field] = value;
    setApplicationData({ ...applicationData, attendees: newAttendees });
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();

    // Validate all attendees
    for (const attendee of applicationData.attendees) {
      if (!attendee.name.trim() || !attendee.email.trim()) {
        showMessage('error', 'All attendees must have name and email');
        return;
      }
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.applyToBazaar(applyingTo._id, applicationData, token);
      showMessage('success', 'Application submitted successfully!');
      setApplyingTo(null);
      await loadData();
    } catch (error) {
      showMessage('error', error.message || 'Failed to submit application');
    }
  };

  const getApplicationStatus = (app) => {
    const statusColors = {
      pending: '#ffc107',
      accepted: '#28a745',
      rejected: '#dc3545'
    };
    return {
      color: statusColors[app.application.status],
      text: app.application.status.charAt(0).toUpperCase() + app.application.status.slice(1)
    };
  };

  const canApply = (bazaar) => {
    const now = new Date();
    return now < new Date(bazaar.registrationDeadline) && now < new Date(bazaar.startDateTime);
  };

  const renderUpcomingBazaars = () => (
    <div className="bazaars-section">
      <h2>Upcoming Bazaars</h2>
      {bazaars.length === 0 ? (
        <div className="no-bazaars">
          <p>No upcoming bazaars available at the moment.</p>
        </div>
      ) : (
        <div className="bazaars-grid">
          {bazaars.map((bazaar) => {
            const hasApplied = myApplications.upcoming.some(app => app._id === bazaar._id) ||
                               myApplications.past.some(app => app._id === bazaar._id);
            const canApplyNow = canApply(bazaar);
            
            return (
              <div key={bazaar._id} className="bazaar-card">
                <h3>{bazaar.name}</h3>
                <div className="bazaar-details">
                  <p><strong>Location:</strong> {bazaar.location}</p>
                  <p><strong>Start:</strong> {formatDateTime(bazaar.startDateTime)}</p>
                  <p><strong>End:</strong> {formatDateTime(bazaar.endDateTime)}</p>
                  <p><strong>Application Deadline:</strong> {formatDateTime(bazaar.registrationDeadline)}</p>
                  <p><strong>Description:</strong> {bazaar.shortDescription}</p>
                </div>
                {hasApplied ? (
                  <div className="applied-badge">Already Applied</div>
                ) : canApplyNow ? (
                  <button className="apply-button" onClick={() => handleApplyClick(bazaar)}>
                    Apply to Join
                  </button>
                ) : (
                  <div className="deadline-passed">Application Deadline Passed</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderMyApplications = () => (
    <div className="applications-section">
      <h2>My Applications</h2>
      
      <h3>Upcoming Bazaars</h3>
      {myApplications.upcoming.length === 0 ? (
        <div className="no-applications">
          <p>No applications for upcoming bazaars.</p>
        </div>
      ) : (
        <div className="applications-grid">
          {myApplications.upcoming.map((app) => {
            const status = getApplicationStatus(app);
            return (
              <div key={app._id} className="application-card">
                <div className="application-header">
                  <h3>{app.name}</h3>
                  <span className="status-badge" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                </div>
                <div className="application-details">
                  <p><strong>Location:</strong> {app.location}</p>
                  <p><strong>Start:</strong> {formatDateTime(app.startDateTime)}</p>
                  <p><strong>End:</strong> {formatDateTime(app.endDateTime)}</p>
                  <p><strong>Booth Size:</strong> {app.application.boothSize}</p>
                  <p><strong>Applied On:</strong> {formatDateTime(app.application.appliedAt)}</p>
                  <div className="attendees-list">
                    <strong>Attendees:</strong>
                    <ul>
                      {app.application.attendees.map((attendee, idx) => (
                        <li key={idx}>{attendee.name} ({attendee.email})</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <h3>Past Bazaars</h3>
      {myApplications.past.length === 0 ? (
        <div className="no-applications">
          <p>No applications for past bazaars.</p>
        </div>
      ) : (
        <div className="applications-grid">
          {myApplications.past.map((app) => {
            const status = getApplicationStatus(app);
            return (
              <div key={app._id} className="application-card">
                <div className="application-header">
                  <h3>{app.name}</h3>
                  <span className="status-badge" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                </div>
                <div className="application-details">
                  <p><strong>Location:</strong> {app.location}</p>
                  <p><strong>Dates:</strong> {formatDateTime(app.startDateTime)} - {formatDateTime(app.endDateTime)}</p>
                  <p><strong>Booth Size:</strong> {app.application.boothSize}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="vendor-dashboard">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="vendor-dashboard">
      <div className="dashboard-header">
        <h1>Welcome, {user.companyName || user.username}!</h1>
        <p>Vendor Dashboard - Apply to bazaars and manage your applications</p>
      </div>

      <div className="dashboard-tabs">
        <button
          className={`tab-button ${activeTab === 'upcoming-bazaars' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming-bazaars')}
        >
          Upcoming Bazaars ({bazaars.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'my-applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-applications')}
        >
          My Applications ({myApplications.upcoming.length + myApplications.past.length})
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'upcoming-bazaars' && renderUpcomingBazaars()}
        {activeTab === 'my-applications' && renderMyApplications()}
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Application Modal */}
      {applyingTo && (
        <div className="modal-overlay" onClick={() => setApplyingTo(null)}>
          <div className="application-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Apply to {applyingTo.name}</h3>
              <button className="close-button" onClick={() => setApplyingTo(null)}>×</button>
            </div>
            <form onSubmit={handleSubmitApplication} className="application-form">
              <div className="form-section">
                <label>Booth Size *</label>
                <div className="booth-size-options">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="boothSize"
                      value="2x2"
                      checked={applicationData.boothSize === '2x2'}
                      onChange={(e) => setApplicationData({ ...applicationData, boothSize: e.target.value })}
                    />
                    <span>2x2</span>
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="boothSize"
                      value="4x4"
                      checked={applicationData.boothSize === '4x4'}
                      onChange={(e) => setApplicationData({ ...applicationData, boothSize: e.target.value })}
                    />
                    <span>4x4</span>
                  </label>
                </div>
              </div>

              <div className="form-section">
                <div className="attendees-header">
                  <label>Attendees (1-5) *</label>
                  {applicationData.attendees.length < 5 && (
                    <button type="button" onClick={handleAddAttendee} className="add-attendee-button">
                      + Add Attendee
                    </button>
                  )}
                </div>
                {applicationData.attendees.map((attendee, index) => (
                  <div key={index} className="attendee-row">
                    <div className="attendee-number">{index + 1}.</div>
                    <div className="attendee-inputs">
                      <input
                        type="text"
                        placeholder="Name"
                        value={attendee.name}
                        onChange={(e) => handleAttendeeChange(index, 'name', e.target.value)}
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={attendee.email}
                        onChange={(e) => handleAttendeeChange(index, 'email', e.target.value)}
                        required
                      />
                    </div>
                    {applicationData.attendees.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAttendee(index)}
                        className="remove-attendee-button"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setApplyingTo(null)} className="cancel-button">
                  Cancel
                </button>
                <button type="submit" className="submit-button">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;

