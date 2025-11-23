import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { eventAPI } from '../services/api';
import './BoothApplicationManagement.css';

// Booth locations
const BOOTH_LOCATIONS = {
  'north-1': 'North 1',
  'north-2': 'North 2',
  'north-3': 'North 3',
  'east-1': 'East 1',
  'east-2': 'East 2',
  'east-3': 'East 3',
  'south-1': 'South 1',
  'south-2': 'South 2',
  'south-3': 'South 3',
  'west-1': 'West 1',
  'west-2': 'West 2',
  'west-3': 'West 3'
};

const BoothApplicationManagement = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [overlappingAlerts, setOverlappingAlerts] = useState([]);
  const [showVotingModal, setShowVotingModal] = useState(false);
  const [votingConflict, setVotingConflict] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState('');
  const [pollTitle, setPollTitle] = useState('');
  const [pollDescription, setPollDescription] = useState('');
  const [pollEndsAt, setPollEndsAt] = useState('');

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    filterApplications();
    detectOverlappingRequests();
  }, [applications, statusFilter]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getAllPlatformBoothApplications(token);
      setApplications(response.data.applications);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to load applications' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setLoading(false);
    }
  };

  const detectOverlappingRequests = () => {
    const pendingApplications = applications.filter(app => app.status === 'pending');
    const conflicts = [];
    
    for (let i = 0; i < pendingApplications.length; i++) {
      for (let j = i + 1; j < pendingApplications.length; j++) {
        const app1 = pendingApplications[i];
        const app2 = pendingApplications[j];
        
        // Check if different vendors
        if (app1.vendor?._id !== app2.vendor?._id) {
          // Check for overlapping dates
          const app1Start = new Date(app1.startDate);
          const app1End = new Date(app1.endDate);
          const app2Start = new Date(app2.startDate);
          const app2End = new Date(app2.endDate);
          
          // Check if date ranges overlap
          const datesOverlap = (
            app1Start <= app2End && app2Start <= app1End
          );
          
          if (datesOverlap) {
            conflicts.push({
              vendor1: app1.vendor?.companyName || 'Unknown Vendor',
              vendor2: app2.vendor?.companyName || 'Unknown Vendor',
              vendor1Id: app1._id,
              vendor2Id: app2._id,
              overlappingPeriod: {
                start: app1Start > app2Start ? app1Start : app2Start,
                end: app1End < app2End ? app1End : app2End
              }
            });
          }
        }
      }
    }
    
    setOverlappingAlerts(conflicts);
  };

  const filterApplications = () => {
    if (statusFilter === 'all') {
      setFilteredApplications(applications);
    } else {
      setFilteredApplications(applications.filter(app => app.status === statusFilter));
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

  const handleAccept = async (application) => {
    if (!window.confirm(`Accept booth application for ${BOOTH_LOCATIONS[application.boothLocation]}?`)) {
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.acceptPlatformBoothApplication(application._id, token);
      setMessage({ type: 'success', text: 'Application accepted successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      await loadApplications();
      setShowDetailsModal(false);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to accept application' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectClick = (application) => {
    setSelectedApplication(application);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      setMessage({ type: 'error', text: 'Please provide a rejection reason' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.rejectPlatformBoothApplication(selectedApplication._id, rejectionReason, token);
      setMessage({ type: 'success', text: 'Application rejected successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      await loadApplications();
      setShowRejectModal(false);
      setShowDetailsModal(false);
      setSelectedApplication(null);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to reject application' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc107',
      accepted: '#28a745',
      rejected: '#dc3545'
    };
    return colors[status] || '#6c757d';
  };

  const getStatusCount = (status) => {
    return applications.filter(app => app.status === status).length;
  };

  const renderDetailsModal = () => {
    if (!showDetailsModal || !selectedApplication) return null;

    const app = selectedApplication;
    const vendor = app.vendor || {};

    return (
      <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
        <div className="details-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Booth Application Details</h3>
            <button className="close-button" onClick={() => setShowDetailsModal(false)}>×</button>
          </div>

          <div className="modal-body">
            {/* Vendor Information */}
            <div className="info-section">
              <h4>Vendor Information</h4>
              <div className="info-grid">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {vendor.logoUrl && (
                    <img src={(vendor.logoUrl && vendor.logoUrl.startsWith('/')) ? `http://localhost:4000${vendor.logoUrl}` : vendor.logoUrl} alt="Vendor Logo" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
                  )}
                  <div className="info-item">
                    <strong>Company Name:</strong>
                    <span>{vendor.companyName || 'N/A'}</span>
                  </div>
                </div>
                <div className="info-item">
                  <strong>Contact Person:</strong>
                  <span>{vendor.firstName} {vendor.lastName}</span>
                </div>
                <div className="info-item">
                  <strong>Email:</strong>
                  <span>{vendor.email}</span>
                </div>
                <div className="info-item">
                  <strong>Username:</strong>
                  <span>{vendor.username}</span>
                </div>
              </div>
            </div>

            {/* Application Information */}
            <div className="info-section">
              <h4>Application Information</h4>
              <div className="info-grid">
                <div className="info-item">
                  <strong>Location:</strong>
                  <span>{BOOTH_LOCATIONS[app.boothLocation]}</span>
                </div>
                <div className="info-item">
                  <strong>Booth Size:</strong>
                  <span>{app.boothSize}</span>
                </div>
                <div className="info-item">
                  <strong>Duration:</strong>
                  <span>{app.duration} week(s)</span>
                </div>
                <div className="info-item">
                  <strong>Status:</strong>
                  <span 
                    className="status-badge" 
                    style={{ backgroundColor: getStatusColor(app.status) }}
                  >
                    {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                  </span>
                </div>
                <div className="info-item">
                  <strong>Start Date:</strong>
                  <span>{formatDate(app.startDate)}</span>
                </div>
                <div className="info-item">
                  <strong>End Date:</strong>
                  <span>{formatDate(app.endDate)}</span>
                </div>
                <div className="info-item">
                  <strong>Applied On:</strong>
                  <span>{formatDateTime(app.appliedAt)}</span>
                </div>
                {app.reviewedBy && (
                  <div className="info-item">
                    <strong>Reviewed By:</strong>
                    <span>{app.reviewedBy.firstName} {app.reviewedBy.lastName}</span>
                  </div>
                )}
                {app.reviewedAt && (
                  <div className="info-item">
                    <strong>Reviewed On:</strong>
                    <span>{formatDateTime(app.reviewedAt)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Attendees */}
            <div className="info-section">
              <h4>Attendees ({app.attendees.length})</h4>
              <div className="attendees-list">
                {app.attendees.map((attendee, index) => (
                  <div key={index} className="attendee-item">
                    <span className="attendee-number">{index + 1}</span>
                    <div className="attendee-info">
                      <strong>{attendee.name}</strong>
                      <span>{attendee.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rejection Reason */}
            {app.status === 'rejected' && app.rejectionReason && (
              <div className="info-section rejection-section">
                <h4>Rejection Reason</h4>
                <p>{app.rejectionReason}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          {app.status === 'pending' && (
            <div className="modal-footer">
              <button 
                className="reject-btn" 
                onClick={() => {
                  setShowDetailsModal(false);
                  handleRejectClick(app);
                }}
                disabled={actionLoading}
              >
                Reject
              </button>
              <button 
                className="accept-btn" 
                onClick={() => handleAccept(app)}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 'Accept'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderRejectModal = () => {
    if (!showRejectModal || !selectedApplication) return null;

    return (
      <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
        <div className="reject-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Reject Application</h3>
            <button className="close-button" onClick={() => setShowRejectModal(false)}>×</button>
          </div>

          <div className="modal-body">
            <p>You are rejecting the booth application for:</p>
            <div className="reject-info">
              <strong>{selectedApplication.vendor?.companyName || 'Vendor'}</strong>
              <span>{BOOTH_LOCATIONS[selectedApplication.boothLocation]}</span>
            </div>

            <div className="form-group">
              <label htmlFor="rejectionReason">Rejection Reason *</label>
              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason for rejection..."
                rows="4"
                required
              />
            </div>
          </div>

          <div className="modal-footer">
            <button 
              className="cancel-btn" 
              onClick={() => setShowRejectModal(false)}
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button 
              className="reject-btn" 
              onClick={handleRejectSubmit}
              disabled={actionLoading}
            >
              {actionLoading ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="booth-application-management">
        <div className="loading">Loading applications...</div>
      </div>
    );
  }

  return (
    <div className="booth-application-management">
      <div className="management-header">
        <h2>Platform Booth Applications</h2>
        <p>Review and manage vendor booth applications</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Overlapping Requests Alert */}
      {overlappingAlerts.length > 0 && (
        <div className="overlapping-alerts">
          <div className="alert-header">
            <span className="alert-icon">⚠️</span>
            <h3>Conflicting Booth Requests Detected</h3>
            <span className="alert-count">{overlappingAlerts.length} conflict{overlappingAlerts.length > 1 ? 's' : ''}</span>
          </div>
          <div className="alerts-list">
            {overlappingAlerts.map((conflict, index) => (
              <div key={index} className="conflict-item">
                <div className="conflict-vendors">
                  <span className="vendor-name">{conflict.vendor1}</span>
                  <span className="vs-text">vs</span>
                  <span className="vendor-name">{conflict.vendor2}</span>
                </div>
                <div className="conflict-period">
                  Overlapping: {formatDate(conflict.overlappingPeriod.start)} - {formatDate(conflict.overlappingPeriod.end)}
                </div>
                <button 
                  className="create-poll-btn"
                  onClick={() => window.location.href = '/vendor-polls/manage'}
                >
                  Create Poll
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status Filters */}
      <div className="filters">
        <button
          className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          All ({applications.length})
        </button>
        <button
          className={`filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          Pending ({getStatusCount('pending')})
        </button>
        <button
          className={`filter-btn ${statusFilter === 'accepted' ? 'active' : ''}`}
          onClick={() => setStatusFilter('accepted')}
        >
          Accepted ({getStatusCount('accepted')})
        </button>
        <button
          className={`filter-btn ${statusFilter === 'rejected' ? 'active' : ''}`}
          onClick={() => setStatusFilter('rejected')}
        >
          Rejected ({getStatusCount('rejected')})
        </button>
        <Link to="/vendor-polls/manage" className="filter-btn vendor-polls-btn">
          Vendor Polls
        </Link>
      </div>

      {/* Applications List */}
      <div className="applications-container">
        {filteredApplications.length === 0 ? (
          <div className="no-applications">
            <p>No {statusFilter !== 'all' ? statusFilter : ''} applications found.</p>
          </div>
        ) : (
          <div className="applications-grid">
            {filteredApplications.map((application) => {
              const vendor = application.vendor || {};
              return (
                <div
                  key={application._id}
                  className="application-card"
                  onClick={() => {
                    setSelectedApplication(application);
                    setShowDetailsModal(true);
                  }}
                >
                  <div className="card-header">
                    <h4>{vendor.companyName || 'Vendor'}</h4>
                    <span 
                      className="status-badge" 
                      style={{ backgroundColor: getStatusColor(application.status) }}
                    >
                      {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                    </span>
                  </div>

                  <div className="card-body">
                    <div className="card-info">
                      <strong>Location:</strong>
                      <span>{BOOTH_LOCATIONS[application.boothLocation]}</span>
                    </div>
                    <div className="card-info">
                      <strong>Size:</strong>
                      <span>{application.boothSize}</span>
                    </div>
                    <div className="card-info">
                      <strong>Duration:</strong>
                      <span>{application.duration} week(s)</span>
                    </div>
                    <div className="card-info">
                      <strong>Dates:</strong>
                      <span>{formatDate(application.startDate)} - {formatDate(application.endDate)}</span>
                    </div>
                    <div className="card-info">
                      <strong>Attendees:</strong>
                      <span>{application.attendees.length} person(s)</span>
                    </div>
                    <div className="card-info">
                      <strong>Applied:</strong>
                      <span>{formatDate(application.appliedAt)}</span>
                    </div>
                  </div>

                  {application.status === 'pending' && (
                    <div className="card-actions">
                      <button
                        className="quick-reject-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRejectClick(application);
                        }}
                      >
                        Reject
                      </button>
                      <button
                        className="quick-accept-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAccept(application);
                        }}
                      >
                        Accept
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modals */}
      {renderDetailsModal()}
      {renderRejectModal()}
    </div>
  );
};

export default BoothApplicationManagement;


