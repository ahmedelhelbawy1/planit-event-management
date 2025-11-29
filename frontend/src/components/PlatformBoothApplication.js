import React, { useState, useEffect } from 'react';
import { eventAPI, vendorApplicationAPI } from '../services/api';
import './PlatformBoothApplication.css';

// Booth locations with coordinates on the map
const BOOTH_LOCATIONS = {
  'north-1': { x: 20, y: 10, label: 'North 1' },
  'north-2': { x: 45, y: 10, label: 'North 2' },
  'north-3': { x: 70, y: 10, label: 'North 3' },
  'east-1': { x: 85, y: 30, label: 'East 1' },
  'east-2': { x: 85, y: 50, label: 'East 2' },
  'east-3': { x: 85, y: 70, label: 'East 3' },
  'south-1': { x: 70, y: 85, label: 'South 1' },
  'south-2': { x: 45, y: 85, label: 'South 2' },
  'south-3': { x: 20, y: 85, label: 'South 3' },
  'west-1': { x: 5, y: 70, label: 'West 1' },
  'west-2': { x: 5, y: 50, label: 'West 2' },
  'west-3': { x: 5, y: 30, label: 'West 3' }
};

const PlatformBoothApplication = ({ user }) => {
  const [activeTab, setActiveTab] = useState('apply');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [formData, setFormData] = useState({
    attendees: [{ name: '', email: '', idDocument: null }],
    duration: 1,
    boothSize: '2x2',
    startDate: ''
  });
  const [applications, setApplications] = useState({
    upcoming: [],
    active: [],
    past: [],
    pending: [],
    rejected: []
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [bookedLocations, setBookedLocations] = useState([]);
  const [uploadingIdFor, setUploadingIdFor] = useState(null);

  useEffect(() => {
    if (activeTab === 'my-applications') {
      loadMyApplications();
    }
  }, [activeTab]);

  const loadMyApplications = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getMyPlatformBoothApplications(token);
      setApplications(response.data);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to load applications' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAttendee = () => {
    if (formData.attendees.length < 5) {
      setFormData({
        ...formData,
        attendees: [...formData.attendees, { name: '', email: '', idDocument: null }]
      });
    }
  };

  const handleRemoveAttendee = (index) => {
    if (formData.attendees.length > 1) {
      const newAttendees = formData.attendees.filter((_, i) => i !== index);
      setFormData({ ...formData, attendees: newAttendees });
    }
  };

  const handleAttendeeChange = (index, field, value) => {
    const newAttendees = [...formData.attendees];
    newAttendees[index][field] = value;
    setFormData({ ...formData, attendees: newAttendees });
  };

  const handleLocationSelect = (location) => {
    if (!bookedLocations.includes(location)) {
      setSelectedLocation(location);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedLocation) {
      setMessage({ type: 'error', text: 'Please select a booth location' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    const invalidAttendees = formData.attendees.some(a => !a.name || !a.email);
    if (invalidAttendees) {
      setMessage({ type: 'error', text: 'Please fill in all attendee details' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    if (!formData.startDate) {
      setMessage({ type: 'error', text: 'Please select a start date' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const applicationData = {
        attendees: formData.attendees.map(({ name, email }) => ({ name, email })),
        duration: parseInt(formData.duration),
        boothLocation: selectedLocation,
        boothSize: formData.boothSize,
        startDate: formData.startDate
      };

      const response = await eventAPI.applyForPlatformBooth(applicationData, token);
      const boothId = response.data.application._id;

      // Upload ID documents if provided
      for (let i = 0; i < formData.attendees.length; i++) {
        const attendee = formData.attendees[i];
        if (attendee.idDocument) {
          const formDataUpload = new FormData();
          formDataUpload.append('idDocument', attendee.idDocument);
          formDataUpload.append('attendeeIndex', i);
          await vendorApplicationAPI.uploadBoothAttendeeId(boothId, i, formDataUpload, token);
        }
      }

      setMessage({ type: 'success', text: 'Application submitted successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);

      // Reset form
      setFormData({
        attendees: [{ name: '', email: '', idDocument: null }],
        duration: 1,
        boothSize: '2x2',
        startDate: ''
      });
      setSelectedLocation('');
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to submit application' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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

  const handleIdUpload = async (boothId, attendeeIndex, file) => {
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('idDocument', file);
      formData.append('attendeeIndex', attendeeIndex);

      await vendorApplicationAPI.uploadBoothAttendeeId(boothId, attendeeIndex, formData, token);
      setMessage({ type: 'success', text: 'ID uploaded successfully' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      await loadMyApplications();
      setUploadingIdFor(null);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to upload ID' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const handlePayFee = async (boothId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorApplicationAPI.payBoothFee(boothId, token);
      
      // Redirect to Stripe Checkout
      if (response.data && response.data.url) {
        window.location.href = response.data.url;
      } else {
        setMessage({ type: 'error', text: 'Payment URL not received from server' });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      }
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to initiate payment' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const handleCancelApplication = async (boothId) => {
    if (!window.confirm('Are you sure you want to cancel this application? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await vendorApplicationAPI.cancelBoothApplication(boothId, token);
      setMessage({ type: 'success', text: 'Application cancelled successfully' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      await loadMyApplications();
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to cancel application' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const isPaymentOverdue = (deadline) => {
    return new Date(deadline) < new Date();
  };

  const handleIdFileChange = (index, file) => {
    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setMessage({ type: 'error', text: 'Only JPEG, PNG, and PDF files are allowed' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setMessage({ type: 'error', text: 'File size must be less than 5MB' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    const newAttendees = [...formData.attendees];
    newAttendees[index].idDocument = file;
    setFormData({ ...formData, attendees: newAttendees });
  };

  const renderApplicationForm = () => (
    <div className="booth-application-form">
      <h3>Apply for Platform Booth</h3>
      
      <form onSubmit={handleSubmit}>
        {/* Map Section */}
        <div className="form-section map-section">
          <label>Select Booth Location *</label>
          <div className="platform-map-container">
            <img src="/platform-map.png" alt="Platform Map" className="platform-map" />
            <div className="booth-markers">
              {Object.entries(BOOTH_LOCATIONS).map(([location, coords]) => (
                <div
                  key={location}
                  className={`booth-marker ${selectedLocation === location ? 'selected' : ''} ${bookedLocations.includes(location) ? 'booked' : ''}`}
                  style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                  onClick={() => handleLocationSelect(location)}
                  title={bookedLocations.includes(location) ? `${coords.label} (Booked)` : coords.label}
                >
                  <div className="marker-dot"></div>
                  <div className="marker-label">{coords.label}</div>
                </div>
              ))}
            </div>
          </div>
          {selectedLocation && (
            <p className="selected-location-info">
              Selected: <strong>{BOOTH_LOCATIONS[selectedLocation].label}</strong>
            </p>
          )}
        </div>

        {/* Attendees Section */}
        <div className="form-section">
          <label>Attendees (Max 5) *</label>
          {formData.attendees.map((attendee, index) => (
            <div key={index} className="attendee-group">
              <div className="attendee-row">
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
                {formData.attendees.length > 1 && (
                  <button
                    type="button"
                    className="remove-attendee-btn"
                    onClick={() => handleRemoveAttendee(index)}
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="id-upload-section">
                <label className="id-upload-label">
                  📄 ID Document (Optional - can be uploaded later):
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleIdFileChange(index, e.target.files[0]);
                      }
                    }}
                    className="id-file-input"
                  />
                </label>
                {attendee.idDocument && (
                  <span className="file-selected">✓ {attendee.idDocument.name}</span>
                )}
              </div>
            </div>
          ))}
          {formData.attendees.length < 5 && (
            <button type="button" className="add-attendee-btn" onClick={handleAddAttendee}>
              + Add Attendee
            </button>
          )}
        </div>

        {/* Duration and Size */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="duration">Duration (weeks) *</label>
            <select
              id="duration"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              required
            >
              <option value="1">1 Week</option>
              <option value="2">2 Weeks</option>
              <option value="3">3 Weeks</option>
              <option value="4">4 Weeks</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="boothSize">Booth Size *</label>
            <select
              id="boothSize"
              value={formData.boothSize}
              onChange={(e) => setFormData({ ...formData, boothSize: e.target.value })}
              required
            >
              <option value="2x2">2x2 meters</option>
              <option value="4x4">4x4 meters</option>
            </select>
          </div>
        </div>

        {/* Start Date */}
        <div className="form-group">
          <label htmlFor="startDate">Start Date *</label>
          <input
            type="date"
            id="startDate"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </div>

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Application'}
        </button>
      </form>
    </div>
  );

  const renderApplicationCard = (application, showDetails = false) => {
    const status = application.status;
    const statusColors = {
      pending: '#ffc107',
      accepted: '#28a745',
      rejected: '#dc3545',
      cancelled: '#6c757d'
    };

    return (
      <div key={application._id} className="application-card">
        <div className="application-header">
          <h4>{BOOTH_LOCATIONS[application.boothLocation]?.label || application.boothLocation}</h4>
          <span 
            className="status-badge" 
            style={{ backgroundColor: statusColors[status] }}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </div>
        <div className="application-details">
          <p><strong>Booth Size:</strong> {application.boothSize}</p>
          <p><strong>Duration:</strong> {application.duration} week(s)</p>
          <p><strong>Start Date:</strong> {formatDate(application.startDate)}</p>
          <p><strong>End Date:</strong> {formatDate(application.endDate)}</p>
          <p><strong>Applied:</strong> {formatDate(application.appliedAt)}</p>

          {/* Payment Information */}
          {application.status === 'accepted' && application.participationFee && (
            <div className="payment-info">
              <p><strong>Participation Fee:</strong> {application.participationFee} EGP</p>
              <p><strong>Payment Status:</strong> 
                <span className={`payment-status ${application.paymentStatus}`}>
                  {application.paymentStatus ? application.paymentStatus.replace('_', ' ').toUpperCase() : 'PENDING'}
                </span>
              </p>
              {application.paymentDeadline && (
                <p><strong>Payment Deadline:</strong> 
                  <span className={isPaymentOverdue(application.paymentDeadline) ? 'overdue' : ''}>
                    {formatDateTime(application.paymentDeadline)}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Attendees List with ID Upload */}
          <div className="attendees-list">
            <strong>Attendees:</strong>
            <ul>
              {application.attendees && application.attendees.map((attendee, idx) => (
                <li key={idx}>
                  {attendee.name} ({attendee.email})
                  {application.status === 'accepted' && (
                    <>
                      {attendee.idDocument ? (
                        <span className="id-uploaded">✓ ID Uploaded</span>
                      ) : (
                        <label className="upload-id-btn">
                          Upload ID
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleIdUpload(application._id, idx, e.target.files[0]);
                              }
                            }}
                            style={{ display: 'none' }}
                          />
                        </label>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {application.status === 'rejected' && application.rejectionReason && (
            <div className="rejection-reason">
              <strong>Rejection Reason:</strong>
              <p>{application.rejectionReason}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="application-actions">
            {application.status === 'pending' && (
              <button 
                className="cancel-btn"
                onClick={() => handleCancelApplication(application._id)}
              >
                Cancel Application
              </button>
            )}
            {application.status === 'accepted' && application.paymentStatus !== 'paid' && (
              <>
                <button 
                  className="pay-btn"
                  onClick={() => handlePayFee(application._id)}
                >
                  Pay Fee ({application.participationFee} EGP)
                </button>
                <button 
                  className="cancel-btn"
                  onClick={() => handleCancelApplication(application._id)}
                >
                  Cancel Application
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderMyApplications = () => (
    <div className="my-applications">
      <h3>My Booth Applications</h3>

      {loading ? (
        <div className="loading">Loading applications...</div>
      ) : (
        <>
          {applications.active.length > 0 && (
            <div className="applications-section">
              <h4>Active ({applications.active.length})</h4>
              <div className="applications-grid">
                {applications.active.map(app => renderApplicationCard(app))}
              </div>
            </div>
          )}

          {applications.upcoming.length > 0 && (
            <div className="applications-section">
              <h4>Upcoming ({applications.upcoming.length})</h4>
              <div className="applications-grid">
                {applications.upcoming.map(app => renderApplicationCard(app))}
              </div>
            </div>
          )}

          {applications.pending.length > 0 && (
            <div className="applications-section">
              <h4>Pending ({applications.pending.length})</h4>
              <div className="applications-grid">
                {applications.pending.map(app => renderApplicationCard(app))}
              </div>
            </div>
          )}

          {applications.rejected.length > 0 && (
            <div className="applications-section">
              <h4>Rejected ({applications.rejected.length})</h4>
              <div className="applications-grid">
                {applications.rejected.map(app => renderApplicationCard(app))}
              </div>
            </div>
          )}

          {applications.past.length > 0 && (
            <div className="applications-section">
              <h4>Past ({applications.past.length})</h4>
              <div className="applications-grid">
                {applications.past.map(app => renderApplicationCard(app))}
              </div>
            </div>
          )}

          {!applications.active.length && 
           !applications.upcoming.length && 
           !applications.pending.length && 
           !applications.rejected.length && 
           !applications.past.length && (
            <div className="no-applications">
              <p>You haven't applied for any booths yet.</p>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="platform-booth-application">
      <div className="dashboard-header">
        <h1>Platform Booth Applications</h1>
        <p>Apply for a booth location on our platform or view your existing applications</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-button ${activeTab === 'apply' ? 'active' : ''}`}
          onClick={() => setActiveTab('apply')}
        >
          Apply for Booth
        </button>
        <button
          className={`tab-button ${activeTab === 'my-applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-applications')}
        >
          My Applications
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'apply' && renderApplicationForm()}
        {activeTab === 'my-applications' && renderMyApplications()}
      </div>
    </div>
  );
};

export default PlatformBoothApplication;


