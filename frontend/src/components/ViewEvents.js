import React, { useState, useEffect, useRef } from 'react';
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
  const [favoritesSet, setFavoritesSet] = useState(new Set());
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' = soonest first, 'desc' = latest first
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterEventType, setFilterEventType] = useState('all');
  const typeSelectRef = useRef(null);
  const sortRef = useRef(null);
  const filtersRowRef = useRef(null);

  useEffect(() => {
    loadEvents();
    loadFavoritesIfNeeded();
  }, []);

  // Layout for the inline sort control is handled by CSS. Keeping the sort control
  // in the normal flow avoids absolute positioning and prevents layout gaps.

  const loadFavoritesIfNeeded = async () => {
    try {
      const token = localStorage.getItem('token');
      const rawUser = localStorage.getItem('user');
      if (!token || !rawUser) return;
      const user = JSON.parse(rawUser);
      const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
      if (!allowed.includes(user.userType)) return;
      const resp = await eventAPI.getFavorites(token);
      const favs = resp.data.favorites || [];
      const set = new Set(favs.map(f => `${f.eventType}:${f.event?._id || f.event}`));
      setFavoritesSet(set);
    } catch (error) {
      // ignore errors silently
    }
  };

  const loadEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getAllEvents(token);
      setEvents(response.data);
    } catch (error) {
      setError('Failed to load events');
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const userCanSort = () => {
    try {
      const rawUser = localStorage.getItem('user');
      if (!rawUser) return false;
      const user = JSON.parse(rawUser);
      const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Admin'];
      return allowed.includes(user.userType);
    } catch (err) {
      return false;
    }
  };

  const parseEventStart = (evt, type) => {
    try {
      if (!evt) return new Date(0);
      if (type === 'gymSession') {
        // gymSession uses `date` and `time` fields
        const date = evt.date || evt.startDateTime || null;
        const time = evt.time || '00:00';
        if (!date) return new Date(0);
        const dt = new Date(date);
        const [hh, mm] = time.split(':').map(n => parseInt(n, 10));
        dt.setHours(hh || 0, mm || 0, 0, 0);
        return dt;
      }
      // other events use startDateTime
      return new Date(evt.startDateTime || evt.date || 0);
    } catch (err) {
      return new Date(0);
    }
  };

  const filterEventsByCriteria = (list, type) => {
    if (!Array.isArray(list)) return [];
    // If an event type filter is selected and does not match this list's type, return empty
    if (filterEventType && filterEventType !== 'all' && filterEventType !== type) return [];
    const searchLower = (searchTerm || '').toLowerCase();
    let out = list.filter(event => {
      if (!searchLower) return true;
      if (event.name && event.name.toLowerCase().includes(searchLower)) return true;
      if (event.shortDescription && event.shortDescription.toLowerCase().includes(searchLower)) return true;
      if (event.location && event.location.toLowerCase().includes(searchLower)) return true;
      if (type === 'workshop' && event.professorsParticipating) {
        const professorNames = event.professorsParticipating.map(p => `${p.firstName} ${p.lastName}`).join(' ');
        if (professorNames.toLowerCase().includes(searchLower)) return true;
      }
      return false;
    });

    if (filterLocation) {
      const loc = filterLocation.toLowerCase();
      out = out.filter(ev => (ev.location || '').toLowerCase().includes(loc));
    }

    if (filterProfessor) {
      const prof = filterProfessor.toLowerCase();
      out = out.filter(ev => {
        if (type === 'gymSession') return false;
        if (type === 'bazaar' || type === 'trip') return (ev.name || '').toLowerCase().includes(prof) || (ev.shortDescription || '').toLowerCase().includes(prof);
        // workshops and conferences
        const names = (ev.professorsParticipating || []).map(p => `${p.firstName} ${p.lastName}`).join(' ').toLowerCase();
        if (names.includes(prof)) return true;
        if ((ev.facultyResponsible || '').toLowerCase().includes(prof)) return true;
        if ((ev.organizers || '').toLowerCase().includes(prof)) return true;
        return (ev.name || '').toLowerCase().includes(prof) || (ev.shortDescription || '').toLowerCase().includes(prof);
      });
    }

    if (filterDate) {
      const t = new Date(filterDate).toDateString();
      out = out.filter(ev => parseEventStart(ev, type).toDateString() === t);
    }

    return out;
  };

  const sortEvents = (list, type) => {
    if (!Array.isArray(list)) return [];
    const sorted = [...list].sort((a, b) => {
      const da = parseEventStart(a, type).getTime();
      const db = parseEventStart(b, type).getTime();
      if (da === db) return 0;
      return sortDirection === 'asc' ? da - db : db - da;
    });
    return sorted;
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

  const handleClearFilters = () => {
    setSearchTerm('');
    setFilterProfessor('');
    setFilterLocation('');
    setFilterDate('');
    setFilterEventType('all');
    setSortDirection('asc');
  };

  const renderBazaars = (list = []) => (
    <div className="events-list">
      {(!Array.isArray(list) || list.length === 0) ? (
        <div className="no-events">
          <p>No bazaars created yet.</p>
        </div>
      ) : (
        sortEvents(list, 'bazaar').map((bazaar) => {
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
                      {/* Favorite button for eligible users */}
                      {(() => {
                        try {
                          const rawUser = localStorage.getItem('user');
                          const user = rawUser ? JSON.parse(rawUser) : null;
                          const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
                          if (!user || !allowed.includes(user.userType)) return null;
                          const key = `bazaar:${bazaar._id}`;
                          const isFav = favoritesSet.has(key);

                          return (
                            <button
                              className={`favorite-button ${isFav ? 'favorited' : ''}`}
                              onClick={async (e) => {
                                e.stopPropagation();
                                const token = localStorage.getItem('token');
                                try {
                                  if (!isFav) {
                                    await eventAPI.addFavorite('bazaar', bazaar._id, token);
                                    setFavoritesSet(prev => new Set(prev).add(key));
                                  } else {
                                    await eventAPI.removeFavorite('bazaar', bazaar._id, token);
                                    setFavoritesSet(prev => {
                                      const copy = new Set(prev);
                                      copy.delete(key);
                                      return copy;
                                    });
                                  }
                                } catch (err) {
                                  setMessage({ type: 'error', text: err.message || 'Failed to update favorite' });
                                  setTimeout(() => setMessage({ type: '', text: '' }), 4000);
                                }
                              }}
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            >
                                {isFav ? '♥' : '♡'}
                            </button>
                          );
                        } catch (err) {
                          return null;
                        }
                      })()}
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

  const renderTrips = (list = []) => (
    <div className="events-list">
      {(!Array.isArray(list) || list.length === 0) ? (
        <div className="no-events">
          <p>No trips created yet.</p>
        </div>
      ) : (
        sortEvents(list, 'trip').map((trip) => {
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
                      {(() => {
                        try {
                          const rawUser = localStorage.getItem('user');
                          const user = rawUser ? JSON.parse(rawUser) : null;
                          const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
                          if (!user || !allowed.includes(user.userType)) return null;
                          const key = `trip:${trip._id}`;
                          const isFav = favoritesSet.has(key);
                          return (
                            <button
                              className={`favorite-button ${isFav ? 'favorited' : ''}`}
                              onClick={async (e) => {
                                e.stopPropagation();
                                const token = localStorage.getItem('token');
                                try {
                                  if (!isFav) {
                                    await eventAPI.addFavorite('trip', trip._id, token);
                                    setFavoritesSet(prev => new Set(prev).add(key));
                                  } else {
                                    await eventAPI.removeFavorite('trip', trip._id, token);
                                    setFavoritesSet(prev => {
                                      const copy = new Set(prev);
                                      copy.delete(key);
                                      return copy;
                                    });
                                  }
                                } catch (err) {
                                  setMessage({ type: 'error', text: err.message || 'Failed to update favorite' });
                                  setTimeout(() => setMessage({ type: '', text: '' }), 4000);
                                }
                              }}
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            >
                                {isFav ? '♥' : '♡'}
                            </button>
                          );
                        } catch (err) {
                          return null;
                        }
                      })()}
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

  const renderWorkshops = (list = []) => (
    <div className="events-list">
      {(!Array.isArray(list) || list.length === 0) ? (
        <div className="no-events">
          <p>No workshops created yet.</p>
        </div>
      ) : (
        sortEvents(list, 'workshop').map((workshop) => {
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
                  {(() => {
                    try {
                      const rawUser = localStorage.getItem('user');
                      const user = rawUser ? JSON.parse(rawUser) : null;
                      const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
                      if (!user || !allowed.includes(user.userType)) return null;
                      const key = `workshop:${workshop._id}`;
                      const isFav = favoritesSet.has(key);
                      return (
                        <button
                          className={`favorite-button ${isFav ? 'favorited' : ''}`}
                          onClick={async (e) => {
                            e.stopPropagation();
                            const token = localStorage.getItem('token');
                            try {
                              if (!isFav) {
                                await eventAPI.addFavorite('workshop', workshop._id, token);
                                setFavoritesSet(prev => new Set(prev).add(key));
                              } else {
                                await eventAPI.removeFavorite('workshop', workshop._id, token);
                                setFavoritesSet(prev => {
                                  const copy = new Set(prev);
                                  copy.delete(key);
                                  return copy;
                                });
                              }
                            } catch (err) {
                              setMessage({ type: 'error', text: err.message || 'Failed to update favorite' });
                              setTimeout(() => setMessage({ type: '', text: '' }), 4000);
                            }
                          }}
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                              {isFav ? '♥' : '♡'}
                        </button>
                      );
                    } catch (err) {
                      return null;
                    }
                  })()}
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

  const renderConferences = (list = []) => (
    <div className="events-list">
      {(!Array.isArray(list) || list.length === 0) ? (
        <div className="no-events">
          <p>No conferences created yet.</p>
        </div>
      ) : (
        sortEvents(list, 'conference').map((conference) => {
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
                  {(() => {
                    try {
                      const rawUser = localStorage.getItem('user');
                      const user = rawUser ? JSON.parse(rawUser) : null;
                      const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
                      if (!user || !allowed.includes(user.userType)) return null;
                      const key = `conference:${conference._id}`;
                      const isFav = favoritesSet.has(key);
                      return (
                        <button
                          className={`favorite-button ${isFav ? 'favorited' : ''}`}
                          onClick={async (e) => {
                            e.stopPropagation();
                            const token = localStorage.getItem('token');
                            try {
                              if (!isFav) {
                                await eventAPI.addFavorite('conference', conference._id, token);
                                setFavoritesSet(prev => new Set(prev).add(key));
                              } else {
                                await eventAPI.removeFavorite('conference', conference._id, token);
                                setFavoritesSet(prev => {
                                  const copy = new Set(prev);
                                  copy.delete(key);
                                  return copy;
                                });
                              }
                            } catch (err) {
                              setMessage({ type: 'error', text: err.message || 'Failed to update favorite' });
                              setTimeout(() => setMessage({ type: '', text: '' }), 4000);
                            }
                          }}
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        >
                              {isFav ? '♥' : '♡'}
                        </button>
                      );
                    } catch (err) {
                      return null;
                    }
                  })()}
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

  const renderGymSessions = (list = []) => (
    <div className="events-list">
      {(!Array.isArray(list) || list.length === 0) ? (
        <div className="no-events">
          <p>No gym sessions created yet.</p>
        </div>
      ) : (
        sortEvents(list, 'gymSession').map((gymSession) => {
          // For gym sessions, we need to calculate startDateTime from date and time
          const startDateTime = new Date(gymSession.date);
          const [hours, minutes] = gymSession.time.split(':');
          startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
          
          const endDateTime = new Date(startDateTime);
          endDateTime.setMinutes(endDateTime.getMinutes() + gymSession.duration);
          
          let status = getEventStatus({ startDateTime, endDateTime });
          let canEdit = canEditEvent({ startDateTime });

          // If gym session was canceled by Events Office, override status and disallow edits
          if (gymSession.status === 'canceled') {
            status = { status: 'canceled', text: 'Canceled', color: '#ff8c00' };
            canEdit = false;
          }
          
          return (
            <div key={gymSession._id} className="event-card">
              <div className="event-header">
                    <h3>{gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1)} Session</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                      {(() => {
                        try {
                          const rawUser = localStorage.getItem('user');
                          const user = rawUser ? JSON.parse(rawUser) : null;
                          const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
                          if (!user || !allowed.includes(user.userType)) return null;
                          const key = `gymSession:${gymSession._id}`;
                          const isFav = favoritesSet.has(key);
                          return (
                            <button
                              className={`favorite-button ${isFav ? 'favorited' : ''}`}
                              onClick={async (e) => {
                                e.stopPropagation();
                                const token = localStorage.getItem('token');
                                try {
                                  if (!isFav) {
                                    await eventAPI.addFavorite('gymSession', gymSession._id, token);
                                    setFavoritesSet(prev => new Set(prev).add(key));
                                  } else {
                                    await eventAPI.removeFavorite('gymSession', gymSession._id, token);
                                    setFavoritesSet(prev => {
                                      const copy = new Set(prev);
                                      copy.delete(key);
                                      return copy;
                                    });
                                  }
                                } catch (err) {
                                  setMessage({ type: 'error', text: err.message || 'Failed to update favorite' });
                                  setTimeout(() => setMessage({ type: '', text: '' }), 4000);
                                }
                              }}
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            >
                              {isFav ? '♥' : '♡'}
                            </button>
                          );
                        } catch (err) {
                          return null;
                        }
                      })()}
                  <button
                    className={`edit-button ${canEdit ? 'enabled' : 'disabled'}`}
                    onClick={() => handleEditEvent(gymSession, 'gym-session')}
                    disabled={!canEdit}
                    title={canEdit ? 'Edit gym session' : 'Cannot edit - session has started'}
                  >
                    ✏️
                  </button>
                      {(() => {
                        try {
                          const rawUser2 = localStorage.getItem('user');
                          const user2 = rawUser2 ? JSON.parse(rawUser2) : null;
                          if (user2 && (user2.userType === 'EventsOffice' || user2.userType === 'Admin')) {
                            return (
                              <>
                                {gymSession.status === 'canceled' ? (
                                  <button
                                    className="delete-button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (!window.confirm(`Reopen this session? This will mark the session as scheduled.`)) return;
                                      try {
                                        const token = localStorage.getItem('token');
                                        await eventAPI.reopenGymSession(gymSession._id, token);
                                        setMessage({ type: 'success', text: 'Gym session reopened' });
                                        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
                                        await loadEvents();
                                      } catch (err) {
                                        setMessage({ type: 'error', text: err.message || 'Failed to reopen session' });
                                        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
                                      }
                                    }}
                                    title="Reopen gym session"
                                  >
                                    ✅
                                  </button>
                                ) : (
                                  <button
                                    className="delete-button"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      if (!window.confirm(`Cancel this session? This will mark the session as canceled.`)) return;
                                      try {
                                        const token = localStorage.getItem('token');
                                        await eventAPI.cancelGymSession(gymSession._id, token);
                                        setMessage({ type: 'success', text: 'Gym session canceled' });
                                        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
                                        await loadEvents();
                                      } catch (err) {
                                        setMessage({ type: 'error', text: err.message || 'Failed to cancel session' });
                                        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
                                      }
                                    }}
                                    title="Cancel gym session"
                                  >
                                    🚫
                                  </button>
                                )}
                              </>
                            );
                          }
                        } catch (err) {
                          return null;
                        }
                        return null;
                      })()}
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

  return (
    <div className="view-events">
      <h2>View Events</h2>
      <p className="events-description">
        View and manage all your created events including bazaars, trips, workshops, conferences, and gym sessions.
      </p>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Filters: big search row, then compact filters with sort */}
      <div className="filters-container">
        <div className="search-row">
          <input
            className="search-input"
            placeholder="Search events by name, professor, location, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filters-row">
          <div className="filters-left">
            <select
              ref={typeSelectRef}
              className="form-select event-type-select"
              value={filterEventType}
              onChange={(e) => setFilterEventType(e.target.value)}
            >
              <option value="all">All Event Types</option>
              <option value="bazaar">Bazaars</option>
              <option value="trip">Trips</option>
              <option value="workshop">Workshops</option>
              <option value="conference">Conferences</option>
              <option value="gymSession">Gym Sessions</option>
            </select>

              {userCanSort() && (
                <div
                  ref={sortRef}
                  className="sort-control inline-sort"
                  style={{
                    background: 'linear-gradient(180deg,#2ecc71,#22c55e)',
                    padding: '8px 12px',
                    borderRadius: 10,
                    boxShadow: '0 6px 18px rgba(34,197,94,0.12)',
                    zIndex: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <label style={{ fontWeight: 600, color: '#fff', marginRight: 6 }}>Sort:</label>
                  <select
                    className="form-select"
                    value={sortDirection}
                    onChange={(e) => setSortDirection(e.target.value)}
                    style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: 'none', padding: '8px 10px', borderRadius: 8 }}
                  >
                    <option value="asc">Soonest first</option>
                    <option value="desc">Latest first</option>
                  </select>
                </div>
              )}

            <input
              className="filter-input"
              placeholder="Professor name"
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
            />

            <input
              className="filter-input"
              placeholder="Location"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
            />
            <input
              type="date"
              className="filter-input date-input"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
            />
          </div>

          <div className="filters-right">
            <button className="clear-filters-button" onClick={handleClearFilters} title="Clear filters">
              <svg className="clear-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path fill="#22c55e" d="M6.225 4.811a1 1 0 0 1 1.414 0L12 9.172l4.36-4.36a1 1 0 1 1 1.415 1.414L13.414 10.586l4.36 4.36a1 1 0 0 1-1.415 1.415L12 12l-4.36 4.36a1 1 0 0 1-1.414-1.415l4.36-4.36-4.36-4.36a1 1 0 0 1 0-1.414z"/>
              </svg>
              Clear
            </button>
          </div>
        </div>
      </div>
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
        {activeTab === 'bazaars' && renderBazaars(filterEventsByCriteria(events.bazaars, 'bazaar'))}
        {activeTab === 'trips' && renderTrips(filterEventsByCriteria(events.trips, 'trip'))}
        {activeTab === 'workshops' && renderWorkshops(filterEventsByCriteria(events.workshops, 'workshop'))}
        {activeTab === 'conferences' && renderConferences(filterEventsByCriteria(events.conferences, 'conference'))}
        {activeTab === 'gym-sessions' && renderGymSessions(filterEventsByCriteria(events.gymSessions, 'gymSession'))}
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
