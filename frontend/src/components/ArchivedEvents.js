import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './ArchivedEvents.css';

const ArchivedEvents = () => {
  const [archivedEvents, setArchivedEvents] = useState({
    bazaars: [],
    trips: [],
    workshops: [],
    conferences: [],
    gymSessions: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    loadArchivedEvents();
  }, []);

  const loadArchivedEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      // Fetch all events
      const [bazaarsRes, tripsRes, workshopsRes, conferencesRes, gymSessionsRes] = await Promise.all([
        eventAPI.getBazaars(),
        eventAPI.getTrips(),
        eventAPI.getWorkshops(token),
        eventAPI.getConferences(),
        eventAPI.getGymSessions()
      ]);

      const now = new Date();

      // Filter only past events (where endDateTime has passed)
      const archivedBazaars = bazaarsRes.data.bazaars.filter(event => 
        new Date(event.endDateTime) < now
      );
      const archivedTrips = tripsRes.data.trips.filter(event => 
        new Date(event.endDateTime) < now
      );
      const archivedWorkshops = workshopsRes.data.workshops.filter(event => 
        new Date(event.endDateTime) < now && event.status === 'published'
      );
      const archivedConferences = conferencesRes.data.conferences.filter(event => 
        new Date(event.endDateTime) < now
      );
      const archivedGymSessions = gymSessionsRes.data.gymSessions.filter(event => 
        new Date(event.endDateTime) < now
      );

      setArchivedEvents({
        bazaars: archivedBazaars,
        trips: archivedTrips,
        workshops: archivedWorkshops,
        conferences: archivedConferences,
        gymSessions: archivedGymSessions
      });

    } catch (error) {
      setError('Failed to load archived events');
      console.error('Error loading archived events:', error);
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

  const getTotalCount = () => {
    return archivedEvents.bazaars.length +
           archivedEvents.trips.length +
           archivedEvents.workshops.length +
           archivedEvents.conferences.length +
           archivedEvents.gymSessions.length;
  };

  const getFilteredEvents = () => {
    switch (activeFilter) {
      case 'bazaars':
        return archivedEvents.bazaars.map(e => ({ ...e, type: 'Bazaar' }));
      case 'trips':
        return archivedEvents.trips.map(e => ({ ...e, type: 'Trip' }));
      case 'workshops':
        return archivedEvents.workshops.map(e => ({ ...e, type: 'Workshop' }));
      case 'conferences':
        return archivedEvents.conferences.map(e => ({ ...e, type: 'Conference' }));
      case 'gymSessions':
        return archivedEvents.gymSessions.map(e => ({ ...e, type: 'Gym Session' }));
      default:
        return [
          ...archivedEvents.bazaars.map(e => ({ ...e, type: 'Bazaar' })),
          ...archivedEvents.trips.map(e => ({ ...e, type: 'Trip' })),
          ...archivedEvents.workshops.map(e => ({ ...e, type: 'Workshop' })),
          ...archivedEvents.conferences.map(e => ({ ...e, type: 'Conference' })),
          ...archivedEvents.gymSessions.map(e => ({ ...e, type: 'Gym Session' }))
        ].sort((a, b) => new Date(b.endDateTime) - new Date(a.endDateTime));
    }
  };

  const renderEventCard = (event) => {
    return (
      <div key={event._id} className="archived-event-card">
        <div className="event-type-badge" data-type={event.type.toLowerCase().replace(' ', '-')}>
          {event.type}
        </div>
        <h3>{event.name}</h3>
        <div className="event-details">
          <div className="detail-row">
            <span className="detail-icon">📍</span>
            <span>{event.location}</span>
          </div>
          <div className="detail-row">
            <span className="detail-icon">📅</span>
            <span>Started: {formatDateTime(event.startDateTime)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-icon">🏁</span>
            <span>Ended: {formatDateTime(event.endDateTime)}</span>
          </div>
          {event.shortDescription && (
            <div className="detail-row description">
              <p>{event.shortDescription}</p>
            </div>
          )}
          {event.type === 'Workshop' && (
            <div className="detail-row">
              <span className="detail-icon">👥</span>
              <span>Registrations: {event.registrations?.length || 0} / {event.capacity}</span>
            </div>
          )}
          {event.type === 'Trip' && (
            <div className="detail-row">
              <span className="detail-icon">💰</span>
              <span>Price: {event.price} EGP</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="archived-events-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading archived events...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="archived-events-container">
        <div className="error-state">
          <p className="error-message">{error}</p>
          <button onClick={loadArchivedEvents} className="retry-btn">Retry</button>
        </div>
      </div>
    );
  }

  const filteredEvents = getFilteredEvents();
  const totalCount = getTotalCount();

  return (
    <div className="archived-events-container">
      <div className="archived-header">
        <div>
          <h2>Archived Events</h2>
          <p>Total archived events: {totalCount}</p>
        </div>
        <button onClick={loadArchivedEvents} className="refresh-btn">
          🔄 Refresh
        </button>
      </div>

      <div className="filter-buttons">
        <button
          className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
          onClick={() => setActiveFilter('all')}
        >
          All ({totalCount})
        </button>
        <button
          className={`filter-btn ${activeFilter === 'bazaars' ? 'active' : ''}`}
          onClick={() => setActiveFilter('bazaars')}
        >
          Bazaars ({archivedEvents.bazaars.length})
        </button>
        <button
          className={`filter-btn ${activeFilter === 'trips' ? 'active' : ''}`}
          onClick={() => setActiveFilter('trips')}
        >
          Trips ({archivedEvents.trips.length})
        </button>
        <button
          className={`filter-btn ${activeFilter === 'workshops' ? 'active' : ''}`}
          onClick={() => setActiveFilter('workshops')}
        >
          Workshops ({archivedEvents.workshops.length})
        </button>
        <button
          className={`filter-btn ${activeFilter === 'conferences' ? 'active' : ''}`}
          onClick={() => setActiveFilter('conferences')}
        >
          Conferences ({archivedEvents.conferences.length})
        </button>
        <button
          className={`filter-btn ${activeFilter === 'gymSessions' ? 'active' : ''}`}
          onClick={() => setActiveFilter('gymSessions')}
        >
          Gym Sessions ({archivedEvents.gymSessions.length})
        </button>
      </div>

      {filteredEvents.length === 0 ? (
        <div className="no-archived-events">
          <span className="empty-icon">📦</span>
          <h3>No Archived Events</h3>
          <p>There are no archived events in this category yet.</p>
        </div>
      ) : (
        <div className="archived-events-grid">
          {filteredEvents.map(event => renderEventCard(event))}
        </div>
      )}
    </div>
  );
};

export default ArchivedEvents;



