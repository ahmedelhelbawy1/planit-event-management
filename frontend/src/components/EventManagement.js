import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './EventManagement.css';

const EventManagement = () => {
  const [events, setEvents] = useState({
    workshops: [],
    trips: [],
    bazaars: [],
    gymSessions: []
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showRestrictionsModal, setShowRestrictionsModal] = useState(false);
  const [restrictions, setRestrictions] = useState([]);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrCode, setQrCode] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await eventAPI.getEventsForManagement(token);
      setEvents(response.data);
    } catch (error) {
      showMessage('error', error?.message || 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleExportRegistrations = async (eventType, eventId, eventName) => {
    try {
      const token = localStorage.getItem('token');
      const response = await eventAPI.exportRegistrations(eventType, eventId, token);
      
      // Create a blob from the response
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${eventName.replace(/[^a-z0-9]/gi, '_')}_registrations.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      showMessage('success', 'Registrations exported successfully!');
    } catch (error) {
      showMessage('error', error?.message || 'Failed to export registrations');
    }
  };

  const handleOpenRestrictionsModal = (event, eventType) => {
    setSelectedEvent({ ...event, eventType });
    setRestrictions(event.userRestrictions || []);
    setShowRestrictionsModal(true);
  };

  const handleToggleRestriction = (userType) => {
    setRestrictions(prev => {
      if (prev.includes(userType)) {
        return prev.filter(r => r !== userType);
      } else {
        return [...prev, userType];
      }
    });
  };

  const handleSaveRestrictions = async () => {
    try {
      const token = localStorage.getItem('token');
      await eventAPI.updateEventRestrictions(
        selectedEvent.eventType,
        selectedEvent._id,
        restrictions,
        token
      );
      
      showMessage('success', 'Event restrictions updated successfully!');
      setShowRestrictionsModal(false);
      fetchEvents(); // Refresh events
    } catch (error) {
      showMessage('error', error?.message || 'Failed to update restrictions');
    }
  };

  const handleGenerateQRCode = async (event, eventType) => {
    try {
      const token = localStorage.getItem('token');
      const response = await eventAPI.generateQRCode(eventType, event._id, token);
      setQrCode({
        dataUrl: response.data.qrCode,
        eventName: response.data.eventName,
        url: response.data.url
      });
      setShowQRModal(true);
      showMessage('success', 'QR code generated successfully!');
    } catch (error) {
      showMessage('error', error?.message || 'Failed to generate QR code');
    }
  };

  const handleDownloadQRCode = () => {
    if (!qrCode) return;
    
    const link = document.createElement('a');
    link.href = qrCode.dataUrl;
    link.download = `${qrCode.eventName.replace(/[^a-z0-9]/gi, '_')}_QR_Code.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getAllEvents = () => {
    const allEvents = [
      ...events.workshops.map(e => ({ ...e, type: 'workshop', typeName: 'Workshop' })),
      ...events.trips.map(e => ({ ...e, type: 'trip', typeName: 'Trip' })),
      ...events.bazaars.map(e => ({ ...e, type: 'bazaar', typeName: 'Bazaar' })),
      ...events.gymSessions.map(e => ({ ...e, type: 'gymsession', typeName: 'Gym Session' }))
    ];

    // Sort by date
    return allEvents.sort((a, b) => {
      const dateA = new Date(a.startDateTime || a.date);
      const dateB = new Date(b.startDateTime || b.date);
      return dateB - dateA;
    });
  };

  const getFilteredEvents = () => {
    const allEvents = getAllEvents();
    const now = new Date();

    switch (filter) {
      case 'upcoming':
        return allEvents.filter(e => new Date(e.startDateTime || e.date) > now);
      case 'past':
        return allEvents.filter(e => new Date(e.endDateTime || e.date) < now);
      case 'workshops':
        return allEvents.filter(e => e.type === 'workshop');
      case 'trips':
        return allEvents.filter(e => e.type === 'trip');
      case 'bazaars':
        return allEvents.filter(e => e.type === 'bazaar');
      case 'gymsessions':
        return allEvents.filter(e => e.type === 'gymsession');
      default:
        return allEvents;
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const userTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];

  if (loading) {
    return (
      <div className="event-management">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading events...</p>
        </div>
      </div>
    );
  }

  const filteredEvents = getFilteredEvents();

  return (
    <div className="event-management">
      <div className="management-header">
        <h2>Event Management</h2>
        <p>Manage event registrations, restrictions, and QR codes</p>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="filter-section">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Events
        </button>
        <button
          className={`filter-btn ${filter === 'upcoming' ? 'active' : ''}`}
          onClick={() => setFilter('upcoming')}
        >
          Upcoming
        </button>
        <button
          className={`filter-btn ${filter === 'past' ? 'active' : ''}`}
          onClick={() => setFilter('past')}
        >
          Past
        </button>
        <button
          className={`filter-btn ${filter === 'workshops' ? 'active' : ''}`}
          onClick={() => setFilter('workshops')}
        >
          Workshops
        </button>
        <button
          className={`filter-btn ${filter === 'trips' ? 'active' : ''}`}
          onClick={() => setFilter('trips')}
        >
          Trips
        </button>
        <button
          className={`filter-btn ${filter === 'bazaars' ? 'active' : ''}`}
          onClick={() => setFilter('bazaars')}
        >
          Bazaars
        </button>
        <button
          className={`filter-btn ${filter === 'gymsessions' ? 'active' : ''}`}
          onClick={() => setFilter('gymsessions')}
        >
          Gym Sessions
        </button>
      </div>

      <div className="events-grid">
        {filteredEvents.length === 0 ? (
          <div className="no-events">
            <p>No events found</p>
          </div>
        ) : (
          filteredEvents.map(event => (
            <div key={`${event.type}-${event._id}`} className="event-card">
              <div className="event-header">
                <h3>{event.name || `${event.type} Session`}</h3>
                <span className={`event-badge ${event.type}`}>{event.typeName}</span>
              </div>
              
              <div className="event-details">
                <div className="detail-row">
                  <span className="detail-label">Location:</span>
                  <span className="detail-value">{event.location || 'N/A'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Start:</span>
                  <span className="detail-value">{formatDate(event.startDateTime || event.date)}</span>
                </div>
                {event.endDateTime && (
                  <div className="detail-row">
                    <span className="detail-label">End:</span>
                    <span className="detail-value">{formatDate(event.endDateTime)}</span>
                  </div>
                )}
                <div className="detail-row">
                  <span className="detail-label">Registrations:</span>
                  <span className="detail-value">
                    {event.registrationCount || 0}
                    {event.capacity && ` / ${event.capacity}`}
                    {event.maxParticipants && ` / ${event.maxParticipants}`}
                  </span>
                </div>
                {event.userRestrictions && event.userRestrictions.length > 0 && (
                  <div className="detail-row">
                    <span className="detail-label">Restricted to:</span>
                    <span className="detail-value restrictions">
                      {event.userRestrictions.join(', ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="event-actions">
                {event.type !== 'conference' && event.registrationCount > 0 && (
                  <button
                    className="action-btn export"
                    onClick={() => handleExportRegistrations(event.type, event._id, event.name)}
                    title="Export registrations to Excel"
                  >
                    📊 Export
                  </button>
                )}
                
                <button
                  className="action-btn restrict"
                  onClick={() => handleOpenRestrictionsModal(event, event.type)}
                  title="Manage user restrictions"
                >
                  🔒 Restrictions
                </button>
                
                {event.type === 'bazaar' && (
                  <button
                    className="action-btn qr"
                    onClick={() => handleGenerateQRCode(event, event.type)}
                    title="Generate QR code"
                  >
                    📱 QR Code
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Restrictions Modal */}
      {showRestrictionsModal && (
        <div className="modal-overlay" onClick={() => setShowRestrictionsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Manage User Restrictions</h3>
              <button className="close-btn" onClick={() => setShowRestrictionsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="modal-description">
                Select which user types can access this event. Leave empty to allow all users.
              </p>
              <div className="restrictions-list">
                {userTypes.map(userType => (
                  <label key={userType} className="restriction-checkbox">
                    <input
                      type="checkbox"
                      checked={restrictions.includes(userType)}
                      onChange={() => handleToggleRestriction(userType)}
                    />
                    <span>{userType}</span>
                  </label>
                ))}
              </div>
              {restrictions.length === 0 && (
                <p className="restriction-note">
                  ℹ️ No restrictions selected - all users can access this event
                </p>
              )}
              {restrictions.length > 0 && (
                <p className="restriction-note">
                  ℹ️ Only {restrictions.join(', ')} can access this event
                </p>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowRestrictionsModal(false)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleSaveRestrictions}>
                Save Restrictions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {showQRModal && qrCode && (
        <div className="modal-overlay" onClick={() => setShowQRModal(false)}>
          <div className="modal-content qr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>QR Code for {qrCode.eventName}</h3>
              <button className="close-btn" onClick={() => setShowQRModal(false)}>×</button>
            </div>
            <div className="modal-body qr-body">
              <p className="qr-description">
                Please head to the nearest GUC gate and use this QR code
              </p>
              <div className="qr-code-container">
                <img src={qrCode.dataUrl} alt="Event QR Code" className="qr-code-image" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setShowQRModal(false)}>
                Close
              </button>
              <button className="btn-primary" onClick={handleDownloadQRCode}>
                Download QR Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventManagement;

