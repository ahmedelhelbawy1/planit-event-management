import React, { useState, useEffect } from 'react';
import { eventAPI, paymentAPI } from '../services/api';
import EventRatingsComments from './EventRatingsComments';
import './MyRegistrations.css';

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState({
    upcoming: { workshops: [], trips: [] },
    past: { workshops: [], trips: [] }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    // Load user data
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadRegistrations();
  }, []);

  const loadRegistrations = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getMyRegistrations(token);
      setRegistrations(response.data);
    } catch (error) {
      setError('Failed to load registrations');
      console.error('Error loading registrations:', error);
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

  const getEventStatus = (event) => {
    const now = new Date();
    const startDate = new Date(event.startDateTime);
    const endDate = new Date(event.endDateTime);
    const regDeadline = new Date(event.registrationDeadline);

    if (now < regDeadline) {
      return { status: 'registration-open', text: 'Registration Open', color: '#28a745' };
    } else if (now >= startDate && now <= endDate) {
      return { status: 'ongoing', text: 'Ongoing', color: '#007bff' };
    } else if (now > endDate) {
      return { status: 'ended', text: 'Ended', color: '#6c757d' };
    } else {
      return { status: 'upcoming', text: 'Upcoming', color: '#ffc107' };
    }
  };

  const handleCancelRegistration = async (eventId, eventType, eventName) => {
    if (!window.confirm(`Are you sure you want to cancel your registration for "${eventName}"? If you paid, the amount will be refunded to your wallet.`)) {
      return;
    }

    try {
      setCancellingId(eventId);
      const token = localStorage.getItem('token');
      const response = await paymentAPI.cancelRegistration(eventId, eventType, token);
      
      setMessage({ 
        type: 'success', 
        text: response.message || 'Registration cancelled successfully'
      });
      
      // Reload registrations
      await loadRegistrations();
      
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to cancel registration' 
      });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setCancellingId(null);
    }
  };

  const canCancelRegistration = (event) => {
    const now = new Date();
    const startDate = new Date(event.startDateTime);
    return now < startDate; // Can only cancel if event hasn't started
  };

  const renderWorkshops = (workshops, isPast = false) => {
    if (workshops.length === 0) {
      return (
        <div className="no-registrations">
          <p>No workshop registrations</p>
        </div>
      );
    }

    return workshops.map((workshop) => {
      const status = getEventStatus(workshop);
      return (
        <div key={workshop._id} className="registration-card">
          <div className="registration-header">
            <h3>{workshop.name}</h3>
            <span className="event-status" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <div className="registration-details">
            <p><strong>Location:</strong> {workshop.location}</p>
            <p><strong>Faculty:</strong> {workshop.facultyResponsible}</p>
            <p><strong>Start:</strong> {formatDateTime(workshop.startDateTime)}</p>
            <p><strong>End:</strong> {formatDateTime(workshop.endDateTime)}</p>
            <p><strong>Registration Deadline:</strong> {formatDateTime(workshop.registrationDeadline)}</p>
            <p><strong>Description:</strong> {workshop.shortDescription}</p>
          </div>
          
          {/* Cancel Registration Button - Only for upcoming events */}
          {!isPast && canCancelRegistration(workshop) && (
            <div className="registration-actions">
              <button
                className="cancel-registration-btn"
                onClick={() => handleCancelRegistration(workshop._id, 'workshop', workshop.name)}
                disabled={cancellingId === workshop._id}
              >
                {cancellingId === workshop._id ? 'Cancelling...' : 'Cancel Registration'}
              </button>
            </div>
          )}
          
          {/* Ratings and Comments Section - Only for past events */}
          {isPast && user && (
            <EventRatingsComments 
              event={workshop}
              eventType="workshop"
              user={user}
              onUpdate={loadRegistrations}
            />
          )}
        </div>
      );
    });
  };

  const renderTrips = (trips, isPast = false) => {
    if (trips.length === 0) {
      return (
        <div className="no-registrations">
          <p>No trip registrations</p>
        </div>
      );
    }

    return trips.map((trip) => {
      const status = getEventStatus(trip);
      return (
        <div key={trip._id} className="registration-card">
          <div className="registration-header">
            <h3>{trip.name}</h3>
            <span className="event-status" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <div className="registration-details">
            <p><strong>Location:</strong> {trip.location}</p>
            <p><strong>Price:</strong> {trip.price} EGP</p>
            <p><strong>Start:</strong> {formatDateTime(trip.startDateTime)}</p>
            <p><strong>End:</strong> {formatDateTime(trip.endDateTime)}</p>
            <p><strong>Registration Deadline:</strong> {formatDateTime(trip.registrationDeadline)}</p>
            <p><strong>Description:</strong> {trip.shortDescription}</p>
          </div>
          
          {/* Cancel Registration Button - Only for upcoming events */}
          {!isPast && canCancelRegistration(trip) && (
            <div className="registration-actions">
              <button
                className="cancel-registration-btn"
                onClick={() => handleCancelRegistration(trip._id, 'trip', trip.name)}
                disabled={cancellingId === trip._id}
              >
                {cancellingId === trip._id ? 'Cancelling...' : 'Cancel Registration'}
              </button>
            </div>
          )}
          
          {/* Ratings and Comments Section - Only for past events */}
          {isPast && user && (
            <EventRatingsComments 
              event={trip}
              eventType="trip"
              user={user}
              onUpdate={loadRegistrations}
            />
          )}
        </div>
      );
    });
  };

  if (loading) {
    return (
      <div className="my-registrations">
        <h2>My Registrations</h2>
        <div className="loading">Loading your registrations...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-registrations">
        <h2>My Registrations</h2>
        <div className="error">{error}</div>
        <button onClick={loadRegistrations} className="retry-button">Retry</button>
      </div>
    );
  }

  const currentRegistrations = registrations[activeTab];
  const totalUpcoming = registrations.upcoming.workshops.length + registrations.upcoming.trips.length;
  const totalPast = registrations.past.workshops.length + registrations.past.trips.length;

  return (
    <div className="my-registrations">
      <div className="registrations-header">
        <h2>My Registrations</h2>
        <p>View all your registered workshops and trips</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="registrations-tabs">
        <button 
          className={`tab-button ${activeTab === 'upcoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('upcoming')}
        >
          Upcoming ({totalUpcoming})
        </button>
        <button 
          className={`tab-button ${activeTab === 'past' ? 'active' : ''}`}
          onClick={() => setActiveTab('past')}
        >
          Past ({totalPast})
        </button>
      </div>

      <div className="registrations-content">
        {totalUpcoming === 0 && totalPast === 0 ? (
          <div className="no-registrations">
            <h3>No Registrations Yet</h3>
            <p>You haven't registered for any workshops or trips.</p>
            <p>Check out the available events and register now!</p>
          </div>
        ) : (
          <>
            <div className="registrations-section">
              <h3>Workshops</h3>
              <div className="registrations-list">
                {renderWorkshops(currentRegistrations.workshops, activeTab === 'past')}
              </div>
            </div>

            <div className="registrations-section">
              <h3>Trips</h3>
              <div className="registrations-list">
                {renderTrips(currentRegistrations.trips, activeTab === 'past')}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MyRegistrations;


