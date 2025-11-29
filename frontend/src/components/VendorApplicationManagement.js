import React, { useState, useEffect } from 'react';
import { eventAPI, vendorDocumentManagementAPI } from '../services/api';
import './VendorApplicationManagement.css';

const VendorApplicationManagement = () => {
  const [bazaars, setBazaars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getAllBazaarApplications(token);
      setBazaars(response.data.bazaars);
    } catch (error) {
      console.error('Error loading applications:', error);
      showMessage('error', 'Failed to load applications');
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

  const handleAcceptApplication = async (bazaarId, applicationId) => {
    if (!window.confirm('Are you sure you want to accept this application?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.acceptBazaarApplication(bazaarId, applicationId, token);
      showMessage('success', 'Application accepted successfully');
      await loadApplications();
    } catch (error) {
      showMessage('error', error.message || 'Failed to accept application');
    }
  };

  const handleRejectApplication = async (bazaarId, applicationId) => {
    if (!window.confirm('Are you sure you want to reject this application?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.rejectBazaarApplication(bazaarId, applicationId, token);
      showMessage('success', 'Application rejected successfully');
      await loadApplications();
    } catch (error) {
      showMessage('error', error.message || 'Failed to reject application');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc107',
      accepted: '#28a745',
      rejected: '#dc3545'
    };
    return colors[status];
  };

  const getFilteredApplications = (applications) => {
    if (filterStatus === 'all') return applications;
    return applications.filter(app => app.status === filterStatus);
  };

  const getTotalApplicationsByStatus = (bazaar) => {
    return {
      pending: bazaar.vendorApplications.filter(app => app.status === 'pending').length,
      accepted: bazaar.vendorApplications.filter(app => app.status === 'accepted').length,
      rejected: bazaar.vendorApplications.filter(app => app.status === 'rejected').length
    };
  };

  const handleDownloadVendorDocument = async (vendorId, documentType) => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorDocumentManagementAPI.downloadVendorDocument(vendorId, documentType, token);
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${documentType}-${vendorId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showMessage('success', 'Document downloaded successfully');
    } catch (error) {
      showMessage('error', error.message || 'Failed to download document');
    }
  };

  const handleDownloadAttendeeId = async (bazaarId, vendorId, attendeeIndex, attendeeName) => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorDocumentManagementAPI.downloadBazaarAttendeeId(bazaarId, vendorId, attendeeIndex, token);
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${attendeeName}-ID.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      showMessage('success', 'Attendee ID downloaded successfully');
    } catch (error) {
      showMessage('error', error.message || 'Failed to download attendee ID');
    }
  };

  if (loading) {
    return (
      <div className="vendor-management">
        <h2>Vendor Applications Management</h2>
        <div className="loading">Loading applications...</div>
      </div>
    );
  }

  return (
    <div className="vendor-management">
      <div className="management-header">
        <h2>Vendor Applications Management</h2>
        <p>View and manage vendor applications for bazaars</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {bazaars.length === 0 ? (
        <div className="no-applications">
          <p>No vendor applications found for upcoming bazaars.</p>
        </div>
      ) : (
        <div className="bazaars-list">
          {bazaars.map((bazaar) => {
            const stats = getTotalApplicationsByStatus(bazaar);
            return (
              <div key={bazaar._id} className="bazaar-section">
                <div className="bazaar-info">
                  <h3>{bazaar.name}</h3>
                  <div className="bazaar-meta">
                    <span><strong>Location:</strong> {bazaar.location}</span>
                    <span><strong>Date:</strong> {formatDateTime(bazaar.startDateTime)} - {formatDateTime(bazaar.endDateTime)}</span>
                  </div>
                  <div className="application-stats">
                    <span className="stat-badge pending">Pending: {stats.pending}</span>
                    <span className="stat-badge accepted">Accepted: {stats.accepted}</span>
                    <span className="stat-badge rejected">Rejected: {stats.rejected}</span>
                  </div>
                </div>

                {/* Filter */}
                <div className="filter-section">
                  <label>Filter by Status:</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="status-filter"
                  >
                    <option value="all">All ({bazaar.vendorApplications.length})</option>
                    <option value="pending">Pending ({stats.pending})</option>
                    <option value="accepted">Accepted ({stats.accepted})</option>
                    <option value="rejected">Rejected ({stats.rejected})</option>
                  </select>
                </div>

                {/* Applications Table */}
                <div className="applications-table-container">
                  <table className="applications-table">
                    <thead>
                      <tr>
                        <th>Vendor</th>
                        <th>Company</th>
                        <th>Booth Size</th>
                        <th>Attendees</th>
                        <th>Applied Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredApplications(bazaar.vendorApplications).map((app) => (
                        <tr key={app._id}>
                          <td>
                            <div className="vendor-info">
                              <div>{app.vendor.firstName} {app.vendor.lastName}</div>
                              <div className="vendor-email">{app.vendor.email}</div>
                            </div>
                          </td>
                          <td>{app.vendor.companyName || 'N/A'}</td>
                          <td>
                            <span className="booth-badge">{app.boothSize}</span>
                          </td>
                          <td>
                            <button
                              className="view-details-button"
                              onClick={() => setSelectedBazaar({ bazaar, app })}
                            >
                              {app.attendees.length} attendee(s)
                            </button>
                          </td>
                          <td>{formatDateTime(app.appliedAt)}</td>
                          <td>
                            <span
                              className="status-badge"
                              style={{ backgroundColor: getStatusColor(app.status) }}
                            >
                              {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              {app.status === 'pending' && (
                                <>
                                  <button
                                    className="accept-button"
                                    onClick={() => handleAcceptApplication(bazaar._id, app._id)}
                                  >
                                    Accept
                                  </button>
                                  <button
                                    className="reject-button"
                                    onClick={() => handleRejectApplication(bazaar._id, app._id)}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {app.status !== 'pending' && (
                                <span className="reviewed-text">
                                  Reviewed {app.reviewedAt && `on ${formatDateTime(app.reviewedAt)}`}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {getFilteredApplications(bazaar.vendorApplications).length === 0 && (
                    <div className="no-filtered-results">
                      No applications match the selected filter.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      {selectedBazaar && (
        <div className="modal-overlay" onClick={() => setSelectedBazaar(null)}>
          <div className="details-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Application Details</h3>
              <button className="close-button" onClick={() => setSelectedBazaar(null)}>×</button>
            </div>
            <div className="modal-content">
              <div className="detail-section">
                <h4>Bazaar</h4>
                <p><strong>{selectedBazaar.bazaar.name}</strong></p>
              </div>
              <div className="detail-section">
                <h4>Vendor Information</h4>
                <p><strong>Name:</strong> {selectedBazaar.app.vendor.firstName} {selectedBazaar.app.vendor.lastName}</p>
                <p><strong>Email:</strong> {selectedBazaar.app.vendor.email}</p>
                <p><strong>Company:</strong> {selectedBazaar.app.vendor.companyName || 'N/A'}</p>
                <div className="document-buttons">
                  <button
                    className="download-doc-btn"
                    onClick={() => handleDownloadVendorDocument(selectedBazaar.app.vendor._id, 'taxCard')}
                  >
                    📄 Download Tax Card
                  </button>
                  <button
                    className="download-doc-btn"
                    onClick={() => handleDownloadVendorDocument(selectedBazaar.app.vendor._id, 'logo')}
                  >
                    🖼️ Download Logo
                  </button>
                </div>
              </div>
              <div className="detail-section">
                <h4>Booth Information</h4>
                <p><strong>Size:</strong> {selectedBazaar.app.boothSize}</p>
              </div>
              <div className="detail-section">
                <h4>Attendees & ID Documents</h4>
                <ul className="attendees-list">
                  {selectedBazaar.app.attendees.map((attendee, idx) => (
                    <li key={idx} className="attendee-item">
                      <div className="attendee-info">
                        <strong>{attendee.name}</strong> - {attendee.email}
                        {attendee.phone && <span className="phone-number"> | {attendee.phone}</span>}
                      </div>
                      {attendee.idDocument ? (
                        <button
                          className="download-id-btn"
                          onClick={() => handleDownloadAttendeeId(
                            selectedBazaar.bazaar._id,
                            selectedBazaar.app.vendor._id,
                            idx,
                            attendee.name
                          )}
                        >
                          📥 Download ID
                        </button>
                      ) : (
                        <span className="no-id-text">ID Not Uploaded</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="detail-section">
                <h4>Application Status</h4>
                <p>
                  <span
                    className="status-badge-large"
                    style={{ backgroundColor: getStatusColor(selectedBazaar.app.status) }}
                  >
                    {selectedBazaar.app.status.charAt(0).toUpperCase() + selectedBazaar.app.status.slice(1)}
                  </span>
                </p>
                <p><strong>Applied On:</strong> {formatDateTime(selectedBazaar.app.appliedAt)}</p>
                {selectedBazaar.app.reviewedAt && (
                  <p><strong>Reviewed On:</strong> {formatDateTime(selectedBazaar.app.reviewedAt)}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorApplicationManagement;


