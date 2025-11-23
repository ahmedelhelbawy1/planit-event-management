import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { eventAPI } from '../services/api';
import './CertificateManagement.css';

const CertificateManagement = () => {
  const location = useLocation();
  const [workshops, setWorkshops] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendingCertificate, setSendingCertificate] = useState(false);

  useEffect(() => {
    loadWorkshops();
  }, []);

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getCertificateWorkshops(token);

      // The backend already filters for finished workshops with registrations
      const completedWorkshops = response.data.workshops;
      
      setWorkshops(completedWorkshops);

      // If a workshopId query param is present, preselect that workshop
      const params = new URLSearchParams(location.search);
      const workshopId = params.get('workshopId');
      if (workshopId) {
        const found = completedWorkshops.find(w => w._id === workshopId);
        if (found) {
          setSelectedWorkshop(found);
        } else {
          setSelectedWorkshop(null);
        }
      } else if (completedWorkshops.length > 0 && !selectedWorkshop) {
        // Auto-select the first workshop if none is selected
        setSelectedWorkshop(completedWorkshops[0]);
      }
    } catch (error) {
      setError('Failed to load workshops');
      console.error('Error loading workshops:', error);
    } finally {
      setLoading(false);
    }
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

  const sendCertificate = async (workshopId, registrationId) => {
    try {
      setSendingCertificate(true);
      const token = localStorage.getItem('token');
      await eventAPI.sendWorkshopCertificate(workshopId, registrationId, token);
      
      // Update the workshop data to reflect certificate sent
      setSelectedWorkshop(prev => {
        const updatedRegistrations = prev.registrations.map(reg => 
          reg._id === registrationId ? { ...reg, certificateSent: true } : reg
        );
        return { ...prev, registrations: updatedRegistrations };
      });
      
      // Update workshops list as well
      setWorkshops(prev => prev.map(workshop => {
        if (workshop._id === workshopId) {
          const updatedRegistrations = workshop.registrations.map(reg => 
            reg._id === registrationId ? { ...reg, certificateSent: true } : reg
          );
          return { ...workshop, registrations: updatedRegistrations };
        }
        return workshop;
      }));
      
      alert('Certificate sent successfully!');
    } catch (error) {
      console.error('Error sending certificate:', error);
      alert(error.message || 'Failed to send certificate');
    } finally {
      setSendingCertificate(false);
    }
  };

  const renderRegistrations = (registrations) => {
    if (!registrations || registrations.length === 0) {
      return <p className="no-registrations">No registrations found for this workshop.</p>;
    }

    return registrations.map((registration) => (
      <div key={registration._id} className="registration-item">
        <div className="registration-info">
          <h4>{registration.name}</h4>
          <p><strong>Email:</strong> {registration.email}</p>
          <p><strong>ID:</strong> {registration.studentStaffId}</p>
          <p><strong>Registered:</strong> {formatDateTime(registration.registeredAt)}</p>
        </div>
        <div className="certificate-status">
          {registration.certificateSent ? (
            <span className="certificate-sent">✓ Certificate Sent</span>
          ) : (
            <button 
              className="send-certificate-btn"
              onClick={() => sendCertificate(selectedWorkshop._id, registration._id)}
              disabled={sendingCertificate}
            >
              {sendingCertificate ? 'Sending...' : 'Send Certificate'}
            </button>
          )}
        </div>
      </div>
    ));
  };

  if (loading) {
    return (
      <div className="certificate-management">
        <h2>Certificate Management</h2>
        <div className="loading">Loading workshops...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="certificate-management">
        <h2>Certificate Management</h2>
        <div className="error">{error}</div>
        <button onClick={loadWorkshops} className="retry-button">Retry</button>
      </div>
    );
  }

  if (workshops.length === 0) {
    return (
      <div className="certificate-management">
        <h2>Certificate Management</h2>
        <div className="no-workshops">
          <h3>No Completed Workshops</h3>
          <p>You don't have any completed workshops with registrations that need certificates.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="certificate-management">
      <div className="certificate-header">
        <h2>Certificate Management</h2>
        <p>Send certificates of attendance to workshop participants</p>
      </div>

      <div className="certificate-content">
        {/* Workshop List */}
        <div className="workshop-list">
          <h3>Completed Workshops</h3>
          {workshops.map((workshop) => (
            <div 
              key={workshop._id} 
              className={`workshop-item ${selectedWorkshop?._id === workshop._id ? 'selected' : ''}`}
              onClick={() => setSelectedWorkshop(workshop)}
            >
              <h4>{workshop.name}</h4>
              <p><strong>Ended:</strong> {formatDateTime(workshop.endDateTime)}</p>
              <p><strong>Registrations:</strong> {workshop.registrations?.length || 0}</p>
              <div className="certificate-progress">
                <span>
                  {workshop.registrations?.filter(reg => reg.certificateSent).length || 0} / {workshop.registrations?.length || 0} 
                  {' '}certificates sent
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Registration Details */}
        {selectedWorkshop && (
          <div className="registration-details">
            <div className="selected-workshop-header">
              <h3>{selectedWorkshop.name}</h3>
              <p>Manage certificates for workshop participants</p>
            </div>
            
            <div className="registrations-list">
              <h4>Participants ({selectedWorkshop.registrations?.length || 0})</h4>
              {renderRegistrations(selectedWorkshop.registrations)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CertificateManagement;
