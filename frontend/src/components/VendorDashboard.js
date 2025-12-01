import React, { useEffect, useState } from 'react';
import { Box, Stack, Tabs, Tab, Typography, Alert, Paper } from '@mui/material';
import { eventAPI, vendorDocumentsAPI, vendorApplicationAPI, loyaltyProgramAPI } from '../services/api';
import Notifications from './Notifications';
import './VendorDashboard.css';

const VendorDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('upcoming-bazaars');
  const [bazaars, setBazaars] = useState([]);
  const [myApplications, setMyApplications] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [applyingTo, setApplyingTo] = useState(null);
  const [applicationData, setApplicationData] = useState({
    attendees: [{ name: '', email: '', idDocument: null }],
    boothSize: '2x2'
  });
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Document verification state
  const [documentsStatus, setDocumentsStatus] = useState({
    documentsVerified: false,
    taxCardUploaded: false,
    logoUploaded: false,
    taxCardFilename: null,
    logoFilename: null
  });
  const [uploadingDocuments, setUploadingDocuments] = useState(false);

  // ID upload and payment state
  const [uploadingIdFor, setUploadingIdFor] = useState(null); // { bazaarId, attendeeIndex }
  const [payingFor, setPayingFor] = useState(null); // { type: 'bazaar'|'booth', id, fee }

  // Loyalty program state
  const [loyaltyStatus, setLoyaltyStatus] = useState(null);
  const [loyaltyForm, setLoyaltyForm] = useState({
    discountRate: '',
    promoCode: '',
    termsAndConditions: ''
  });
  const [showLoyaltyForm, setShowLoyaltyForm] = useState(false);

  useEffect(() => {
    loadData();
    loadDocumentsStatus();
    loadLoyaltyStatus();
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

  const loadDocumentsStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorDocumentsAPI.getDocumentsStatus(token);
      setDocumentsStatus(response.data);
    } catch (error) {
      console.error('Error loading documents status:', error);
    }
  };

  const loadLoyaltyStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await loyaltyProgramAPI.getMyLoyaltyStatus(token);
      setLoyaltyStatus(response.data);
    } catch (error) {
      console.error('Error loading loyalty status:', error);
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
      attendees: [{ name: '', email: '', idDocument: null }],
      boothSize: '2x2'
    });
  };

  const handleAddAttendee = () => {
    if (applicationData.attendees.length < 5) {
      setApplicationData({
        ...applicationData,
        attendees: [...applicationData.attendees, { name: '', email: '', idDocument: null }]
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
        showMessage('error', 'All attendees must have name, email, and ID document');
        return;
      }
      if (!attendee.idDocument) {
        showMessage('error', 'All attendees must have an ID document uploaded');
        return;
      }
    }

    try {
      const token = localStorage.getItem('token');
      
      // First, submit the basic application (without ID documents)
      const applicationPayload = {
        attendees: applicationData.attendees.map(a => ({ name: a.name, email: a.email })),
        boothSize: applicationData.boothSize
      };
      
      await eventAPI.applyToBazaar(applyingTo._id, applicationPayload, token);
      
      // Then, upload ID documents for each attendee
      const bazaarResponse = await eventAPI.getMyBazaarApplications(token);
      const myApp = bazaarResponse.data.upcoming.find(app => app._id === applyingTo._id);
      
      if (myApp) {
        for (let i = 0; i < applicationData.attendees.length; i++) {
          const attendee = applicationData.attendees[i];
          if (attendee.idDocument) {
            const formData = new FormData();
            formData.append('idDocument', attendee.idDocument);
            formData.append('attendeeIndex', i);
            await vendorApplicationAPI.uploadBazaarAttendeeId(myApp._id, i, formData, token);
          }
        }
      }
      
      showMessage('success', 'Application submitted successfully with ID documents!');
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
      rejected: '#dc3545',
      cancelled: '#6c757d'
    };
    return {
      color: statusColors[app.application.status],
      text: app.application.status.charAt(0).toUpperCase() + app.application.status.slice(1)
    };
  };

  // Handle ID upload for attendee
  const handleIdUpload = async (bazaarId, attendeeIndex, file) => {
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('idDocument', file);
      formData.append('attendeeIndex', attendeeIndex);

      await vendorApplicationAPI.uploadBazaarAttendeeId(bazaarId, attendeeIndex, formData, token);
      showMessage('success', 'ID uploaded successfully');
      await loadData();
      setUploadingIdFor(null);
    } catch (error) {
      showMessage('error', error.message || 'Failed to upload ID');
    }
  };

  // Handle payment for accepted application
  const handlePayFee = async (type, id) => {
    try {
      const token = localStorage.getItem('token');

      let response;
      if (type === 'bazaar') {
        response = await vendorApplicationAPI.payBazaarFee(id, token);
      } else {
        response = await vendorApplicationAPI.payBoothFee(id, token);
      }

      // Redirect to Stripe Checkout
      if (response.success && response.data.url) {
        window.location.href = response.data.url;
      } else {
        throw new Error('Failed to create payment session');
      }
    } catch (error) {
      showMessage('error', error.message || 'Payment failed');
    }
  };

  // Handle cancellation of application
  const handleCancelApplication = async (type, id) => {
    if (!window.confirm('Are you sure you want to cancel this application? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (type === 'bazaar') {
        await vendorApplicationAPI.cancelBazaarApplication(id, token);
      } else {
        await vendorApplicationAPI.cancelBoothApplication(id, token);
      }
      showMessage('success', 'Application cancelled successfully');
      await loadData();
    } catch (error) {
      showMessage('error', error.message || 'Failed to cancel application');
    }
  };

  // Check if payment deadline has passed
  const isPaymentOverdue = (deadline) => {
    return new Date() > new Date(deadline);
  };

  // Handle loyalty program application
  const handleLoyaltySubmit = async (e) => {
    e.preventDefault();

    if (!loyaltyForm.discountRate || !loyaltyForm.promoCode || !loyaltyForm.termsAndConditions) {
      showMessage('error', 'All fields are required');
      return;
    }

    if (loyaltyForm.discountRate < 1 || loyaltyForm.discountRate > 100) {
      showMessage('error', 'Discount rate must be between 1 and 100');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await loyaltyProgramAPI.applyToLoyaltyProgram(loyaltyForm, token);
      showMessage('success', 'Loyalty program application submitted successfully!');
      setShowLoyaltyForm(false);
      setLoyaltyForm({ discountRate: '', promoCode: '', termsAndConditions: '' });
      await loadLoyaltyStatus();
    } catch (error) {
      showMessage('error', error.message || 'Failed to submit application');
    }
  };

  // Handle loyalty program cancellation
  const handleLoyaltyCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel your participation in the GUC Loyalty Program?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await loyaltyProgramAPI.cancelLoyaltyProgram(token);
      showMessage('success', 'Loyalty program participation cancelled');
      await loadLoyaltyStatus();
    } catch (error) {
      showMessage('error', error.message || 'Failed to cancel participation');
    }
  };

  const canApply = (bazaar) => {
    const now = new Date();
    return now < new Date(bazaar.registrationDeadline) && now < new Date(bazaar.startDateTime);
  };

  const handleDocumentUpload = async (documentType, file) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      showMessage('error', 'Only image files (JPEG, PNG, GIF) and PDFs are allowed');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      showMessage('error', 'File size must be less than 5MB');
      return;
    }

    try {
      setUploadingDocuments(true);
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append(documentType, file);

      const response = await vendorDocumentsAPI.uploadDocuments(formData, token);
      showMessage('success', response.message);
      await loadDocumentsStatus();
    } catch (error) {
      showMessage('error', error.message || 'Failed to upload document');
    } finally {
      setUploadingDocuments(false);
    }
  };

  const handleViewDocument = async (documentType) => {
    try {
      const token = localStorage.getItem('token');
      const blob = await vendorDocumentsAPI.getDocument(documentType, token);
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      showMessage('error', 'Failed to load document');
    }
  };

  const renderDocumentsTab = () => (
    <div className="documents-section">
      <h2>Verification Documents</h2>
      
      {documentsStatus.documentsVerified ? (
        <div className="verification-status verified">
          <span className="status-icon">✓</span>
          <span>Your account is verified! Both documents have been uploaded successfully.</span>
        </div>
      ) : (
        <div className="verification-status pending">
          <span className="status-icon">⚠</span>
          <span>Please upload both your tax card and company logo to complete verification.</span>
        </div>
      )}

      <div className="documents-grid">
        {/* Tax Card Upload */}
        <div className="document-card">
          <h3>Tax Card</h3>
          <p className="document-description">
            Upload your company's tax card to verify business validity.
          </p>
          
          {documentsStatus.taxCardUploaded ? (
            <div className="document-uploaded">
              <div className="upload-info">
                <span className="status-badge success">✓ Uploaded</span>
                <p className="filename">{documentsStatus.taxCardFilename}</p>
                {documentsStatus.taxCardUploadedAt && (
                  <p className="upload-date">
                    Uploaded: {new Date(documentsStatus.taxCardUploadedAt).toLocaleString()}
                  </p>
                )}
              </div>
              <div className="document-actions">
                <button 
                  className="view-button"
                  onClick={() => handleViewDocument('taxCard')}
                >
                  View Document
                </button>
                <label className="reupload-button">
                  Replace
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleDocumentUpload('taxCard', e.target.files[0])}
                    style={{ display: 'none' }}
                    disabled={uploadingDocuments}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="document-upload">
              <label className="upload-button">
                <span>{uploadingDocuments ? 'Uploading...' : 'Choose File'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleDocumentUpload('taxCard', e.target.files[0])}
                  style={{ display: 'none' }}
                  disabled={uploadingDocuments}
                />
              </label>
              <p className="upload-hint">Supported: JPG, PNG, GIF, PDF (Max 5MB)</p>
            </div>
          )}
        </div>

        {/* Logo Upload */}
        <div className="document-card">
          <h3>Company Logo</h3>
          <p className="document-description">
            Upload your company logo to represent your brand.
          </p>
          
          {documentsStatus.logoUploaded ? (
            <div className="document-uploaded">
              <div className="upload-info">
                <span className="status-badge success">✓ Uploaded</span>
                <p className="filename">{documentsStatus.logoFilename}</p>
                {documentsStatus.logoUploadedAt && (
                  <p className="upload-date">
                    Uploaded: {new Date(documentsStatus.logoUploadedAt).toLocaleString()}
                  </p>
                )}
              </div>
              <div className="document-actions">
                <button 
                  className="view-button"
                  onClick={() => handleViewDocument('logo')}
                >
                  View Document
                </button>
                <label className="reupload-button">
                  Replace
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleDocumentUpload('logo', e.target.files[0])}
                    style={{ display: 'none' }}
                    disabled={uploadingDocuments}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="document-upload">
              <label className="upload-button">
                <span>{uploadingDocuments ? 'Uploading...' : 'Choose File'}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleDocumentUpload('logo', e.target.files[0])}
                  style={{ display: 'none' }}
                  disabled={uploadingDocuments}
                />
              </label>
              <p className="upload-hint">Supported: JPG, PNG, GIF, PDF (Max 5MB)</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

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
                  
                  {/* Payment Information */}
                  {app.application.status === 'accepted' && (
                    <div className="payment-info">
                      <p><strong>Participation Fee:</strong> {app.application.participationFee} EGP</p>
                      <p><strong>Payment Status:</strong> 
                        <span className={`payment-status ${app.application.paymentStatus}`}>
                          {app.application.paymentStatus.replace('_', ' ').toUpperCase()}
                        </span>
                      </p>
                      {app.application.paymentDeadline && (
                        <p><strong>Payment Deadline:</strong> 
                          <span className={isPaymentOverdue(app.application.paymentDeadline) ? 'overdue' : ''}>
                            {formatDateTime(app.application.paymentDeadline)}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  <div className="attendees-list">
                    <strong>Attendees:</strong>
                    <ul>
                      {app.application.attendees.map((attendee, idx) => (
                        <li key={idx}>
                          {attendee.name} ({attendee.email})
                          {app.application.status === 'accepted' && (
                            <>
                              {attendee.idDocument ? (
                                <span className="id-uploaded">✓ ID Uploaded</span>
                              ) : (
                                <label className="upload-id-btn">
                                  Upload ID
                                  <input
                                    type="file"
                                    accept="image/*,application/pdf"
                                    onChange={(e) => handleIdUpload(app._id, idx, e.target.files[0])}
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
                  
                  {/* Action Buttons */}
                  <div className="application-actions">
                    {app.application.status === 'pending' && (
                      <button 
                        className="cancel-btn"
                        onClick={() => handleCancelApplication('bazaar', app._id)}
                      >
                        Cancel Application
                      </button>
                    )}
                    
                    {app.application.status === 'accepted' && app.application.paymentStatus !== 'paid' && (
                      <button 
                        className="cancel-btn"
                        onClick={() => handleCancelApplication('bazaar', app._id)}
                      >
                        Cancel Application
                      </button>
                    )}
                    
                    {app.application.status === 'accepted' && app.application.paymentStatus === 'pending' && (
                      <button 
                        className="pay-btn"
                        onClick={() => setPayingFor({ type: 'bazaar', id: app._id, fee: app.application.participationFee })}
                      >
                        Pay Fee ({app.application.participationFee} EGP)
                      </button>
                    )}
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

  const renderLoyaltyProgram = () => (
    <div className="loyalty-program-section">
      <h2>🎁 GUC Loyalty Program</h2>
      <p className="section-description">
        Join the GUC Loyalty Program to offer exclusive discounts to GUC students, staff, and faculty members.
      </p>

      {!loyaltyStatus || loyaltyStatus.status === 'none' || loyaltyStatus.status === 'cancelled' ? (
        <div className="loyalty-apply-container">
          <div className="info-card">
            <h3>Benefits of Joining</h3>
            <ul>
              <li>✓ Increased visibility among GUC community</li>
              <li>✓ Attract more customers through exclusive offers</li>
              <li>✓ Build brand loyalty with students and staff</li>
              <li>✓ Featured in GUC loyalty partners directory</li>
            </ul>
          </div>

          {loyaltyStatus?.status === 'cancelled' && (
            <div className="alert alert-info">
              <p>You previously cancelled your participation. You can apply again below.</p>
            </div>
          )}

          {!showLoyaltyForm ? (
            <button 
              className="apply-loyalty-btn"
              onClick={() => setShowLoyaltyForm(true)}
            >
              Apply to Join Loyalty Program
            </button>
          ) : (
            <form onSubmit={handleLoyaltySubmit} className="loyalty-form">
              <h3>Loyalty Program Application</h3>

              <div className="form-group">
                <label>Discount Rate (%) *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={loyaltyForm.discountRate}
                  onChange={(e) => setLoyaltyForm({ ...loyaltyForm, discountRate: e.target.value })}
                  placeholder="e.g., 10"
                  required
                />
                <small>Percentage discount you'll offer to GUC community members</small>
              </div>

              <div className="form-group">
                <label>Promo Code *</label>
                <input
                  type="text"
                  value={loyaltyForm.promoCode}
                  onChange={(e) => setLoyaltyForm({ ...loyaltyForm, promoCode: e.target.value.toUpperCase() })}
                  placeholder="e.g., GUC2024"
                  maxLength="50"
                  required
                />
                <small>Unique code that GUC members will use to get the discount</small>
              </div>

              <div className="form-group">
                <label>Terms and Conditions *</label>
                <textarea
                  value={loyaltyForm.termsAndConditions}
                  onChange={(e) => setLoyaltyForm({ ...loyaltyForm, termsAndConditions: e.target.value })}
                  placeholder="Describe any terms, conditions, or restrictions for this offer..."
                  rows="6"
                  maxLength="2000"
                  required
                />
                <small>{loyaltyForm.termsAndConditions.length}/2000 characters</small>
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => {
                  setShowLoyaltyForm(false);
                  setLoyaltyForm({ discountRate: '', promoCode: '', termsAndConditions: '' });
                }} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </div>
      ) : loyaltyStatus.status === 'active' ? (
        <div className="loyalty-status-card active">
          <div className="status-icon">✅</div>
          <h3>Active Loyalty Partner</h3>
          <p>Congratulations! You are now part of the GUC Loyalty Program.</p>
          <div className="application-details">
            <p><strong>Discount Rate:</strong> {loyaltyStatus.application.discountRate}%</p>
            <p><strong>Promo Code:</strong> <span className="promo-code-display">{loyaltyStatus.application.promoCode}</span></p>
            <p><strong>Terms & Conditions:</strong></p>
            <div className="terms-box">{loyaltyStatus.application.termsAndConditions}</div>
            <p><strong>Activated On:</strong> {formatDateTime(loyaltyStatus.application.activatedAt)}</p>
          </div>
          <button 
            className="cancel-btn"
            onClick={handleLoyaltyCancel}
          >
            Cancel Participation
          </button>
        </div>
      ) : null}
    </div>
  );

  const tabs = [
    {
      value: 'verification',
      label: `Verification ${documentsStatus.documentsVerified ? '✓' : '⚠'}`,
    },
    {
      value: 'upcoming-bazaars',
      label: `Bazaar Opportunities (${bazaars.length})`,
    },
    {
      value: 'my-applications',
      label: `My Applications (${myApplications.upcoming.length + myApplications.past.length})`,
    },
    {
      value: 'loyalty-program',
      label: `Loyalty Program ${loyaltyStatus?.status === 'active' ? '✓' : ''}`,
    },
  ];

  if (loading) {
    return (
      <div className="vendor-dashboard">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <Box className="vendor-dashboard">
      <Stack
        className="dashboard-header"
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
      >
        <Box>
          <Typography variant="h4">
            Welcome, {user.companyName || user.username}!
          </Typography>
          <Typography color="text.secondary">
            Vendor dashboard — apply to bazaars and manage your applications
          </Typography>
        </Box>
        <Notifications />
      </Stack>

      {/* Payment Modal */}
      {payingFor && (
        <div className="modal-overlay" onClick={() => setPayingFor(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>Payment Required</h2>
            <p>Amount: <strong>{payingFor.fee} EGP</strong></p>
            <p className="payment-note">
              You will be redirected to Stripe's secure checkout page to complete your payment.
            </p>
            <div className="modal-actions">
              <button 
                className="btn-primary"
                onClick={() => handlePayFee(payingFor.type, payingFor.id)}
              >
                Proceed to Payment
              </button>
              <button 
                className="btn-secondary"
                onClick={() => setPayingFor(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {message.text && (
        <Alert
          severity={message.type === 'error' ? 'error' : 'success'}
          onClose={() => setMessage({ type: '', text: '' })}
          sx={{ mb: 3 }}
        >
          {message.text}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid rgba(92,106,196,0.2)',
          mb: 3,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2 }}
        >
          {tabs.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
      </Paper>

      <Box className="tab-content">
        {activeTab === 'verification' && renderDocumentsTab()}
        {activeTab === 'upcoming-bazaars' && renderUpcomingBazaars()}
        {activeTab === 'my-applications' && renderMyApplications()}
        {activeTab === 'loyalty-program' && renderLoyaltyProgram()}
      </Box>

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
                      <div className="id-upload-field">
                        <label className="id-upload-label">
                          {attendee.idDocument ? (
                            <span className="file-selected">✓ {attendee.idDocument.name}</span>
                          ) : (
                            <span>Upload ID *</span>
                          )}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                              if (e.target.files[0]) {
                                handleAttendeeChange(index, 'idDocument', e.target.files[0]);
                              }
                            }}
                            style={{ display: 'none' }}
                            required
                          />
                        </label>
                      </div>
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
    </Box>
  );
};

export default VendorDashboard;

