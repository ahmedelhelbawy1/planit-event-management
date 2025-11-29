import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import EditBazaarModal from './EditBazaarModal';
import EditTripModal from './EditTripModal';
import EditWorkshopModal from './EditWorkshopModal';
import EditConferenceModal from './EditConferenceModal';
import EditGymSessionModal from './EditGymSessionModal';
import BazaarDetailsModal from './BazaarDetailsModal';
import './ViewEvents.css';

const ViewEvents = () => {
  const [activeTab, setActiveTab] = useState('bazaars');
  const [events, setEvents] = useState({
    bazaars: [],
    trips: [],
    workshops: [],
    conferences: [],
    gymSessions: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingEvent, setEditingEvent] = useState(null);
  const [editModalType, setEditModalType] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [user, setUser] = useState(null);
  
  // Filter states
  const [filters, setFilters] = useState({
    name: '',
    location: '',
    date: '',
    professorName: '',
    sortBy: 'date-desc'
  });

  useEffect(() => {
    // Load user data
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadEvents();
  }, []);

  useEffect(() => {
    // Reload events when filters change
    loadEvents();
  }, [filters]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Build query params from filters
      const buildQueryParams = (type) => {
        const params = new URLSearchParams();
        if (filters.name) params.append('name', filters.name);
        if (filters.location) params.append('location', filters.location);
        if (filters.date) params.append('date', filters.date);
        if (filters.sortBy) params.append('sortBy', filters.sortBy);
        if (filters.professorName && (type === 'workshop' || type === 'conference')) {
          params.append('professorName', filters.professorName);
        }
        return params.toString();
      };

      // Fetch all event types with filters
      const [bazaarsRes, tripsRes, workshopsRes, conferencesRes, gymSessionsRes] = await Promise.all([
        fetch(`http://localhost:4000/api/events/bazaars?${buildQueryParams('bazaar')}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        }).then(r => r.json()),
        fetch(`http://localhost:4000/api/events/trips?${buildQueryParams('trip')}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        }).then(r => r.json()),
        fetch(`http://localhost:4000/api/events/workshops?${buildQueryParams('workshop')}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        }).then(r => r.json()),
        fetch(`http://localhost:4000/api/events/conferences?${buildQueryParams('conference')}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        }).then(r => r.json()),
        eventAPI.getGymSessions(token)
      ]);

      // Filter out past/archived events (only show upcoming/ongoing events)
      const now = new Date();
      
      setEvents({
        bazaars: (bazaarsRes.data?.bazaars || []).filter(event => new Date(event.endDateTime) >= now),
        trips: (tripsRes.data?.trips || []).filter(event => new Date(event.endDateTime) >= now),
        workshops: (workshopsRes.data?.workshops || []).filter(event => new Date(event.endDateTime) >= now),
        conferences: (conferencesRes.data?.conferences || []).filter(event => new Date(event.endDateTime) >= now),
        gymSessions: (gymSessionsRes.data?.gymSessions || []).filter(event => new Date(event.endDateTime) >= now)
      });
    } catch (error) {
      setError('Failed to load events');
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      name: '',
      location: '',
      date: '',
      professorName: '',
      sortBy: 'date-desc'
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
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
      return { status: 'registration-closed', text: 'Registration Closed', color: '#dc3545' };
    }
  };

  const canEditEvent = (event) => {
    const now = new Date();
    const startDate = new Date(event.startDateTime);
    return now < startDate;
  };

  const handleEditEvent = (event, type) => {
    if (!canEditEvent(event)) {
      setMessage({ type: 'error', text: 'Cannot edit event that has already started' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }
    setEditingEvent(event);
    setEditModalType(type);
  };

  const handleEditSuccess = (message) => {
    setMessage({ type: 'success', text: message });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    loadEvents(); // Reload events to show updated data
  };

  const handleCloseEditModal = () => {
    setEditingEvent(null);
    setEditModalType(null);
  };

  const handleDeleteEvent = async (eventId, eventType, eventName) => {
    if (!window.confirm(`Are you sure you want to delete "${eventName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      switch (eventType) {
        case 'bazaar':
          await eventAPI.deleteBazaar(eventId, token);
          break;
        case 'trip':
          await eventAPI.deleteTrip(eventId, token);
          break;
        case 'conference':
          await eventAPI.deleteConference(eventId, token);
          break;
        case 'gymSession':
          await eventAPI.deleteGymSession(eventId, token);
          break;
        default:
          throw new Error('Invalid event type');
      }

      setMessage({ type: 'success', text: `${eventType} deleted successfully!` });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      await loadEvents();
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to delete event' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    }
  };

  const renderBazaars = () => (
    <div className="events-list">
      {events.bazaars.length === 0 ? (
        <div className="no-events">
          <p>No bazaars created yet.</p>
        </div>
      ) : (
        events.bazaars.map((bazaar) => {
          const status = getEventStatus(bazaar);
          const canEdit = canEditEvent(bazaar);
          return (
            <div key={bazaar._id} className="event-card">
              <div className="event-header">
                <h3 onClick={() => setSelectedBazaar(bazaar)} style={{ cursor: 'pointer', flex: 1 }}>
                  {bazaar.name}
                </h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  <button 
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditEvent(bazaar, 'bazaar');
                    }}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit bazaar' : 'Cannot edit - event has started'}
                  >
                    ✏️
                  </button>
                  <button 
                    className="delete-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteEvent(bazaar._id, 'bazaar', bazaar.name);
                    }}
                    title="Delete bazaar"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="event-details" onClick={() => setSelectedBazaar(bazaar)} style={{ cursor: 'pointer' }}>
                <p><strong>Location:</strong> {bazaar.location}</p>
                <p><strong>Start:</strong> {formatDateTime(bazaar.startDateTime)}</p>
                <p><strong>End:</strong> {formatDateTime(bazaar.endDateTime)}</p>
                <p><strong>Registration Deadline:</strong> {formatDateTime(bazaar.registrationDeadline)}</p>
                <p><strong>Description:</strong> {bazaar.shortDescription}</p>
                {bazaar.vendorApplications && bazaar.vendorApplications.length > 0 && (
                  <p className="vendor-count-badge">
                    <strong>Vendors:</strong> {bazaar.vendorApplications.length} participating
                  </p>
                )}
                <p style={{ color: '#667eea', fontSize: '14px', marginTop: '8px', fontStyle: 'italic' }}>
                  Click to view details and vendors
                </p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderTrips = () => (
    <div className="events-list">
      {events.trips.length === 0 ? (
        <div className="no-events">
          <p>No trips created yet.</p>
        </div>
      ) : (
        events.trips.map((trip) => {
          const status = getEventStatus(trip);
          const canEdit = canEditEvent(trip);
          return (
            <div key={trip._id} className="event-card">
              <div className="event-header">
                <h3>{trip.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  <button 
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={() => handleEditEvent(trip, 'trip')}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit trip' : 'Cannot edit - event has started'}
                  >
                    ✏️
                  </button>
                  <button 
                    className="delete-button"
                    onClick={() => handleDeleteEvent(trip._id, 'trip', trip.name)}
                    title="Delete trip"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="event-details">
                <p><strong>Location:</strong> {trip.location}</p>
                <p><strong>Price:</strong> {trip.price} EGP</p>
                <p><strong>Capacity:</strong> {trip.capacity} participants</p>
                <p><strong>Start:</strong> {formatDateTime(trip.startDateTime)}</p>
                <p><strong>End:</strong> {formatDateTime(trip.endDateTime)}</p>
                <p><strong>Registration Deadline:</strong> {formatDateTime(trip.registrationDeadline)}</p>
                <p><strong>Description:</strong> {trip.shortDescription}</p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderWorkshops = () => (
    <div className="events-list">
      {events.workshops.length === 0 ? (
        <div className="no-events">
          <p>No workshops created yet.</p>
        </div>
      ) : (
        events.workshops.map((workshop) => {
          const status = getEventStatus(workshop);
          const canEdit = canEditEvent(workshop);
          return (
            <div key={workshop._id} className="event-card">
              <div className="event-header">
                <h3>{workshop.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  <button 
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={() => handleEditEvent(workshop, 'workshop')}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit workshop' : 'Cannot edit - event has started'}
                  >
                    ✏️
                  </button>
                </div>
              </div>
              <div className="event-details">
                <p><strong>Location:</strong> {workshop.location}</p>
                <p><strong>Faculty:</strong> {workshop.facultyResponsible}</p>
                <p><strong>Capacity:</strong> {workshop.capacity} participants</p>
                <p><strong>Budget:</strong> {workshop.requiredBudget} EGP ({workshop.fundingSource})</p>
                <p><strong>Start:</strong> {formatDateTime(workshop.startDateTime)}</p>
                <p><strong>End:</strong> {formatDateTime(workshop.endDateTime)}</p>
                <p><strong>Registration Deadline:</strong> {formatDateTime(workshop.registrationDeadline)}</p>
                <p><strong>Description:</strong> {workshop.shortDescription}</p>
                {workshop.professorsParticipating.length > 0 && (
                  <p><strong>Professors:</strong> {workshop.professorsParticipating.map(p => `${p.firstName} ${p.lastName}`).join(', ')}</p>
                )}
                {workshop.extraRequiredResources && (
                  <p><strong>Extra Resources:</strong> {workshop.extraRequiredResources}</p>
                )}
                <details className="agenda-details">
                  <summary>View Full Agenda</summary>
                  <div className="agenda-content">
                    {workshop.fullAgenda.split('\n').map((line, index) => (
                      <p key={index}>{line}</p>
                    ))}
                  </div>
                </details>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderConferences = () => (
    <div className="events-list">
      {events.conferences.length === 0 ? (
        <div className="no-events">
          <p>No conferences created yet.</p>
        </div>
      ) : (
        events.conferences.map((conference) => {
          const status = getEventStatus(conference);
          const canEdit = canEditEvent(conference);
          return (
            <div key={conference._id} className="event-card">
              <div className="event-header">
                <h3>{conference.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  <button
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={() => handleEditEvent(conference, 'conference')}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit conference' : 'Cannot edit - event has started'}
                  >
                    ✏️
                  </button>
                  <button 
                    className="delete-button"
                    onClick={() => handleDeleteEvent(conference._id, 'conference', conference.name)}
                    title="Delete conference"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="event-details">
                <p><strong>Start:</strong> {formatDateTime(conference.startDateTime)}</p>
                <p><strong>End:</strong> {formatDateTime(conference.endDateTime)}</p>
                <p><strong>Website:</strong> <a href={conference.conferenceWebsiteLink} target="_blank" rel="noopener noreferrer">{conference.conferenceWebsiteLink}</a></p>
                <p><strong>Budget:</strong> {conference.requiredBudget} EGP</p>
                <p><strong>Funding:</strong> {conference.fundingSource}</p>
                <p><strong>Description:</strong> {conference.shortDescription}</p>
                <details>
                  <summary>Full Agenda</summary>
                  <div className="agenda-content">
                    {conference.fullAgenda}
                  </div>
                </details>
                {conference.extraRequiredResources && (
                  <details>
                    <summary>Extra Resources</summary>
                    <div className="resources-content">
                      {conference.extraRequiredResources}
                    </div>
                  </details>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderGymSessions = () => (
    <div className="events-list">
      {events.gymSessions.length === 0 ? (
        <div className="no-events">
          <p>No gym sessions created yet.</p>
        </div>
      ) : (
        events.gymSessions.map((gymSession) => {
          // For gym sessions, we need to calculate startDateTime from date and time
          const startDateTime = new Date(gymSession.date);
          const [hours, minutes] = gymSession.time.split(':');
          startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          
          const endDateTime = new Date(startDateTime);
          endDateTime.setMinutes(endDateTime.getMinutes() + gymSession.duration);
          
          const status = getEventStatus({ startDateTime, endDateTime });
          const canEdit = canEditEvent({ startDateTime });
          
          return (
            <div key={gymSession._id} className="event-card">
              <div className="event-header">
                <h3>{gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1)} Session</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  <button
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={() => handleEditEvent(gymSession, 'gym-session')}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit gym session' : 'Cannot edit - session has started'}
                  >
                    ✏️
                  </button>
                  <button 
                    className="delete-button"
                    onClick={() => handleDeleteEvent(gymSession._id, 'gymSession', `${gymSession.type} Session`)}
                    title="Delete gym session"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <div className="event-details">
                <p><strong>Date:</strong> {formatDate(gymSession.date)}</p>
                <p><strong>Time:</strong> {gymSession.time}</p>
                <p><strong>Duration:</strong> {gymSession.duration} minutes</p>
                <p><strong>Type:</strong> {gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1)}</p>
                <p><strong>Max Participants:</strong> {gymSession.maxParticipants}</p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="view-events">
        <h2>View Events</h2>
        <div className="loading">Loading events...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="view-events">
        <h2>View Events</h2>
        <div className="error">{error}</div>
        <button onClick={loadEvents} className="retry-button">Retry</button>
      </div>
    );
  }

  const renderFilterBar = () => (
    <div className="filter-bar">
      <h3>Filter & Sort Events</h3>
      <div className="filter-controls">
        <div className="filter-group">
          <label>Event Name</label>
          <input
            type="text"
            placeholder="Search by name..."
            value={filters.name}
            onChange={(e) => handleFilterChange('name', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label>Location</label>
          <input
            type="text"
            placeholder="Search by location..."
            value={filters.location}
            onChange={(e) => handleFilterChange('location', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label>Date</label>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => handleFilterChange('date', e.target.value)}
          />
        </div>
        
        {(activeTab === 'workshops' || activeTab === 'conferences') && (
          <div className="filter-group">
            <label>Professor Name</label>
            <input
              type="text"
              placeholder="Search by professor..."
              value={filters.professorName}
              onChange={(e) => handleFilterChange('professorName', e.target.value)}
            />
          </div>
        )}
        
        <div className="filter-group">
          <label>Sort By</label>
          <select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
          >
            <option value="date-desc">Date (Newest First)</option>
            <option value="date-asc">Date (Oldest First)</option>
            <option value="created-desc">Recently Added</option>
          </select>
        </div>
        
        <button className="clear-filters-btn" onClick={clearFilters}>
          Clear Filters
        </button>
      </div>
    </div>
  );

  return (
    <div className="view-events">
      <h2>View Events</h2>
      <p className="events-description">
        View and manage all your created events including bazaars, trips, workshops, conferences, and gym sessions.
      </p>

      {renderFilterBar()}

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Event Type Tabs */}
      <div className="event-tabs">
        <button 
          className={`tab-button ${activeTab === 'bazaars' ? 'active' : ''}`}
          onClick={() => setActiveTab('bazaars')}
        >
          Bazaars ({events.bazaars.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'trips' ? 'active' : ''}`}
          onClick={() => setActiveTab('trips')}
        >
          Trips ({events.trips.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'workshops' ? 'active' : ''}`}
          onClick={() => setActiveTab('workshops')}
        >
          Workshops ({events.workshops.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'conferences' ? 'active' : ''}`}
          onClick={() => setActiveTab('conferences')}
        >
          Conferences ({events.conferences.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'gym-sessions' ? 'active' : ''}`}
          onClick={() => setActiveTab('gym-sessions')}
        >
          Gym Sessions ({events.gymSessions.length})
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'bazaars' && renderBazaars()}
        {activeTab === 'trips' && renderTrips()}
        {activeTab === 'workshops' && renderWorkshops()}
        {activeTab === 'conferences' && renderConferences()}
        {activeTab === 'gym-sessions' && renderGymSessions()}
      </div>

      {/* Edit Modals */}
      {editModalType === 'bazaar' && (
        <EditBazaarModal
          bazaar={editingEvent}
          isOpen={!!editingEvent}
          onClose={handleCloseEditModal}
          onSuccess={handleEditSuccess}
        />
      )}
      
      {editModalType === 'trip' && (
        <EditTripModal
          trip={editingEvent}
          isOpen={!!editingEvent}
          onClose={handleCloseEditModal}
          onSuccess={handleEditSuccess}
        />
      )}
      
      {editModalType === 'workshop' && (
        <EditWorkshopModal
          workshop={editingEvent}
          isOpen={!!editingEvent}
          onClose={handleCloseEditModal}
          onSuccess={handleEditSuccess}
        />
      )}

      {editModalType === 'conference' && (
        <EditConferenceModal
          conference={editingEvent}
          isOpen={!!editingEvent}
          onClose={handleCloseEditModal}
          onSuccess={handleEditSuccess}
        />
      )}

      {editModalType === 'gym-session' && (
        <EditGymSessionModal
          gymSession={editingEvent}
          isOpen={!!editingEvent}
          onClose={handleCloseEditModal}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* Bazaar Details Modal */}
      <BazaarDetailsModal
        bazaar={selectedBazaar}
        isOpen={!!selectedBazaar}
        onClose={() => setSelectedBazaar(null)}
      />
    </div>
  );
};

export default ViewEvents;
