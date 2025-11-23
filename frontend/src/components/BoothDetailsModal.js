import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './BoothDetailsModal.css';
import RatingSection from './ratings/RatingSection';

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

const BoothDetailsModal = ({ booth, isOpen, onClose }) => {
  const [editMode, setEditMode] = useState(false);
  const [localAttendees, setLocalAttendees] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (booth && booth.attendees) {
      setLocalAttendees(booth.attendees.map(a => ({ name: a.name, email: a.email, file: null, idUrl: a.idUrl })));
    }
  }, [booth]);

  if (!isOpen || !booth) return null;

  const rawUser = localStorage.getItem('user');
  const currentUser = rawUser ? JSON.parse(rawUser) : null;
  const isVendorOwner = currentUser && booth.vendor && (currentUser.id === booth.vendor._id || currentUser.id === booth.vendor);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const vendor = booth.vendor || {};
  const vendorName = vendor.companyName || 
                     `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 
                     'Vendor';
  const contactName = `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'N/A';
  const email = vendor.email || 'N/A';

  const isActive = () => {
    const now = new Date();
    const start = new Date(booth.startDate);
    const end = new Date(booth.endDate);
    return now >= start && now <= end;
  };

  const getStatus = () => {
    const now = new Date();
    const start = new Date(booth.startDate);
    const end = new Date(booth.endDate);
    
    if (now < start) {
      return { text: 'Upcoming', color: '#ffc107' };
    } else if (now >= start && now <= end) {
      return { text: 'Active', color: '#28a745' };
    } else {
      return { text: 'Ended', color: '#6c757d' };
    }
  };

  const status = getStatus();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="booth-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-content">
            <h2>{BOOTH_LOCATIONS[booth.boothLocation] || booth.boothLocation}</h2>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Booth Information */}
          <div className="info-section">
            <h3>Booth Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <strong>Location:</strong>
                <span>{BOOTH_LOCATIONS[booth.boothLocation]}</span>
              </div>
              <div className="info-item">
                <strong>Booth Size:</strong>
                <span>{booth.boothSize}</span>
              </div>
              <div className="info-item">
                <strong>Duration:</strong>
                <span>{booth.duration} week(s)</span>
              </div>
              <div className="info-item">
                <strong>Start Date:</strong>
                <span>{formatDate(booth.startDate)}</span>
              </div>
              <div className="info-item">
                <strong>End Date:</strong>
                <span>{formatDate(booth.endDate)}</span>
              </div>
            </div>
          </div>

          {/* Vendor Information */}
          <div className="vendor-section">
            <h3>Vendor Information</h3>
            <div className="vendor-card">
              <div className="vendor-header">
                {vendor.logoUrl && (
                  <img src={(vendor.logoUrl && vendor.logoUrl.startsWith('/')) ? `http://localhost:4000${vendor.logoUrl}` : vendor.logoUrl} alt="Vendor Logo" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, marginRight: 12 }} />
                )}
                <h4>{vendorName}</h4>
                <span className="booth-size-badge">{booth.boothSize}</span>
              </div>
              <div className="vendor-details">
                <p className="vendor-contact">
                  <strong>Contact:</strong> {contactName}
                </p>
                <p className="vendor-email">
                  <strong>Email:</strong> {email}
                </p>
                <div className="attendees-info">
                  <strong>Attendees:</strong> {booth.attendees?.length || 0} person(s)
                  {booth.attendees && booth.attendees.length > 0 && (
                    <div className="attendees-list">
                      {booth.attendees.map((attendee, index) => (
                        <div key={index} className="attendee-item">
                          <span className="attendee-number">{index + 1}</span>
                          <div className="attendee-info">
                            <strong>{attendee.name}</strong>
                            <span>{attendee.email}</span>
                            {attendee.idUrl && (
                              <a
                                className="view-id-link"
                                href={(attendee.idUrl && attendee.idUrl.startsWith('/')) ? `http://localhost:4000${attendee.idUrl}` : attendee.idUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                              >
                                View ID
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {isVendorOwner && (
                    <div style={{ marginTop: 12 }}>
                      {!editMode ? (
                        <button className="btn btn-secondary" onClick={() => setEditMode(true)}>Manage Attendees</button>
                      ) : (
                        <div className="attendees-edit">
                          {uploadError && <div style={{ color: '#b00020', marginBottom: 8 }}>{uploadError}</div>}
                          {localAttendees.map((att, idx) => (
                            <div key={idx} className="attendee-edit-row">
                              <input type="text" placeholder="Full name" value={att.name || ''} onChange={(e) => { const copy = [...localAttendees]; copy[idx].name = e.target.value; setLocalAttendees(copy); }} />
                              <input type="email" placeholder="Email" value={att.email || ''} onChange={(e) => { const copy = [...localAttendees]; copy[idx].email = e.target.value; setLocalAttendees(copy); }} />
                              <input type="file" accept="image/*,application/pdf" onChange={(e) => { const copy = [...localAttendees]; copy[idx].file = e.target.files[0]; setLocalAttendees(copy); }} />
                              {att.idUrl && (
                                <a className="view-id-link" href={(att.idUrl && att.idUrl.startsWith('/')) ? `http://localhost:4000${att.idUrl}` : att.idUrl} target="_blank" rel="noreferrer noopener">View ID</a>
                              )}
                              <button className="btn btn-link" onClick={() => { const copy = [...localAttendees]; copy.splice(idx,1); setLocalAttendees(copy); }}>Remove</button>
                            </div>
                          ))}
                          <div style={{ marginTop: 8 }}>
                            <button className="btn btn-primary" onClick={() => setLocalAttendees(prev => [...prev, { name: '', email: '', file: null }])}>Add Attendee</button>
                            <button className="btn btn-secondary" style={{ marginLeft: 8 }} onClick={() => setEditMode(false)}>Cancel</button>
                          </div>
                          <div style={{ marginTop: 12 }}>
                            <button className="btn btn-primary" disabled={isUploading} onClick={async () => {
                              setUploadError('');
                              // validate
                              if (localAttendees.some(a => !a.name || !a.email)) {
                                setUploadError('Please provide name and email for all attendees');
                                return;
                              }
                              setIsUploading(true);
                              try {
                              const formData = new FormData();
                              formData.append('attendees', JSON.stringify(localAttendees.map(a => ({ name: a.name, email: a.email }))));
                              // attach files as file0, file1, ...
                              localAttendees.forEach((a, i) => { if (a.file) formData.append(`file${i}`, a.file); });
                              const token = localStorage.getItem('token');
                              const resp = await eventAPI.uploadPlatformBoothAttendees(booth._id, formData, token);
                                // success: refresh by closing edit mode and updating attendees list
                                setEditMode(false);
                                // reload page to reflect changes (simple approach)
                                window.location.reload();
                              } catch (err) {
                                console.error('Upload error', err);
                                setUploadError(err.message || 'Upload failed');
                              } finally {
                                setIsUploading(false);
                              }
                            }}>{isUploading ? 'Uploading…' : 'Save Attendees & IDs'}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ratings and Reviews Section */}
        <RatingSection eventType="Booth" eventId={booth._id} />
      </div>

      <div className="modal-footer">
        <button className="close-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

export default BoothDetailsModal;


