import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import GymCalendar from './GymCalendar';
import BazaarDetailsModal from './BazaarDetailsModal';
import WorkshopDetailsModal from './WorkshopDetailsModal';
import TripDetailsModal from './TripDetailsModal';
import BoothDetailsModal from './BoothDetailsModal';
import CourtsView from './CourtsView';
import './UserDashboard.css';

const UserDashboard = ({ user }) => {
  const [events, setEvents] = useState({
    bazaars: [],
    trips: [],
    workshops: []
  });
  const [platformBooths, setPlatformBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [favoritesSet, setFavoritesSet] = useState(new Set());
  const [activeTab, setActiveTab] = useState('bazaars');
  const [searchTerm, setSearchTerm] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [registeringFor, setRegisteringFor] = useState(null); // { event, type }
  const [registrationData, setRegistrationData] = useState({
    name: '',
    email: '',
    studentStaffId: ''
  });
  const [registeringLoading, setRegisteringLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' = soonest first

  useEffect(() => {
    loadPublicEvents();
    loadPlatformBooths();
    // Pre-fill user data if logged in
    if (user) {
      setRegistrationData({
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email || '',
        studentStaffId: user.username || ''
      });
    }
    loadFavoritesIfNeeded();
  }, [user]);

  const loadFavoritesIfNeeded = async () => {
    try {
      const token = localStorage.getItem('token');
      const rawUser = localStorage.getItem('user');
      if (!token || !rawUser) return;
      const userObj = JSON.parse(rawUser);
      const allowed = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
      if (!allowed.includes(userObj.userType)) return;
      const resp = await eventAPI.getFavorites(token);
      const favs = resp.data.favorites || [];
      const set = new Set(favs.map(f => `${f.eventType}:${f.event?._id || f.event}`));
      setFavoritesSet(set);
    } catch (err) {
      // ignore errors silently
    }
  };

  const loadPublicEvents = async () => {
    try {
      setLoading(true);
      // For now, we'll load all events. In a real app, you'd have a public events endpoint
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await eventAPI.getAllEvents(token);
          setEvents(response.data);
        } catch (error) {
          // If user doesn't have access to events API, set empty events
          setEvents({ bazaars: [], trips: [], workshops: [] });
        }
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPlatformBooths = async () => {
    try {
      const response = await eventAPI.getAcceptedPlatformBooths();
      setPlatformBooths(response.data.booths || []);
    } catch (error) {
      console.error('Error loading platform booths:', error);
      setPlatformBooths([]);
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
      return { status: 'registration-closed', text: 'Registration Closed', color: '#dc3545' };
    }
  };

  // Filter events based on search term and event type
  const filterEvents = (eventList, eventType) => {
    return eventList.filter(event => {
      // Check if event type matches filter
      if (eventTypeFilter !== 'all' && eventType !== eventTypeFilter) {
        return false;
      }

      // If no search term, return all events of this type
      if (!searchTerm.trim()) {
        return true;
      }

      const searchLower = searchTerm.toLowerCase();
      
      // Search in event name
      if (event.name && event.name.toLowerCase().includes(searchLower)) {
        return true;
      }

      // Search in event description
      if (event.shortDescription && event.shortDescription.toLowerCase().includes(searchLower)) {
        return true;
      }

      // Search in location
      if (event.location && event.location.toLowerCase().includes(searchLower)) {
        return true;
      }

      // For workshops, search in professor names
      if (eventType === 'workshops' && event.professorsParticipating) {
        const professorNames = event.professorsParticipating
          .map(prof => `${prof.firstName} ${prof.lastName}`)
          .join(' ');
        if (professorNames.toLowerCase().includes(searchLower)) {
          return true;
        }
      }

      // For workshops, search in faculty
      if (eventType === 'workshops' && event.facultyResponsible && 
          event.facultyResponsible.toLowerCase().includes(searchLower)) {
        return true;
      }

      return false;
    });
  };

  // Enhanced filter wrapper that applies additional explicit filters
  const applyFilters = (list, type) => {
    let out = filterEvents(list, type);

    if (filterLocation && filterLocation.trim()) {
      const loc = filterLocation.toLowerCase();
      out = out.filter(ev => (ev.location || '').toLowerCase().includes(loc));
    }

    if (filterProfessor && filterProfessor.trim()) {
      const prof = filterProfessor.toLowerCase();
      out = out.filter(ev => {
        if (type === 'workshops') {
          const names = (ev.professorsParticipating || []).map(p => `${p.firstName} ${p.lastName}`).join(' ').toLowerCase();
          if (names.includes(prof)) return true;
          if ((ev.facultyResponsible || '').toLowerCase().includes(prof)) return true;
        }
        if (type === 'conferences') {
          // try common fields that may contain professor names
          if ((ev.organizers || '').toLowerCase().includes(prof)) return true;
          if ((ev.speakers || '').toLowerCase().includes(prof)) return true;
        }
        // fallback: check event name/description
        if ((ev.name || '').toLowerCase().includes(prof)) return true;
        return false;
      });
    }

    if (filterDate) {
      const target = new Date(filterDate).toDateString();
      out = out.filter(ev => {
        const dt = parseEventStart(ev, type).toDateString();
        return dt === target;
      });
    }

    return out;
  };

  const parseEventStart = (evt, type) => {
    try {
      if (!evt) return new Date(0);
      if (type === 'gymSession') {
        const date = evt.date || evt.startDateTime || null;
        const time = evt.time || '00:00';
        if (!date) return new Date(0);
        const dt = new Date(date);
        const [hh, mm] = time.split(':').map(n => parseInt(n, 10));
        dt.setHours(hh || 0, mm || 0, 0, 0);
        return dt;
      }
      return new Date(evt.startDateTime || evt.date || 0);
    } catch (err) {
      return new Date(0);
    }
  };

  const sortEvents = (list, type) => {
    if (!Array.isArray(list)) return [];
    return [...list].sort((a, b) => {
      const da = parseEventStart(a, type).getTime();
      const db = parseEventStart(b, type).getTime();
      if (da === db) return 0;
      return sortDirection === 'asc' ? da - db : db - da;
    });
  };

  const handleRegisterClick = (event, type) => {
    const status = getEventStatus(event);
    if (status.status !== 'registration-open') {
      setMessage({ type: 'error', text: 'Registration is not open for this event' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    // Check access control restrictions
    if (event.accessControl?.isRestricted) {
      const rawUser = localStorage.getItem('user');
      const user = rawUser ? JSON.parse(rawUser) : null;
      
      if (!user) {
        setMessage({ type: 'error', text: 'You must be logged in to register for this event' });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
        return;
      }

      if (!event.accessControl.allowedUserTypes?.includes(user.userType)) {
        setMessage({ type: 'error', text: `This event is restricted to ${event.accessControl.allowedUserTypes.join(', ')} users. You cannot register.` });
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
        return;
      }
    }

    setRegisteringFor({ event, type });
  };

  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();
    
    if (!registrationData.name || !registrationData.email || !registrationData.studentStaffId) {
      setMessage({ type: 'error', text: 'All fields are required' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
    }

    setRegisteringLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      if (registeringFor.type === 'workshop') {
        await eventAPI.registerForWorkshop(registeringFor.event._id, registrationData, token);
      } else if (registeringFor.type === 'trip') {
        await eventAPI.registerForTrip(registeringFor.event._id, registrationData, token);
      }

      setMessage({ type: 'success', text: `Successfully registered for ${registeringFor.event.name}!` });
      setRegisteringFor(null);
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Failed to register' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } finally {
      setRegisteringLoading(false);
    }
  };

  const handleRegistrationCancel = () => {
    setRegisteringFor(null);
  };

  // Get filtered events for each type
  const filteredBazaars = applyFilters(events.bazaars || [], 'bazaars');
  const filteredTrips = applyFilters(events.trips || [], 'trips');
  const filteredWorkshops = applyFilters(events.workshops || [], 'workshops');

  const renderBazaars = () => (
    <div className="events-list">
      {filteredBazaars.length === 0 ? (
        <div className="no-events">
          <p>{searchTerm || eventTypeFilter !== 'all' ? 'No bazaars found matching your search criteria.' : 'No bazaars available at the moment.'}</p>
        </div>
      ) : (
        sortEvents(filteredBazaars, 'bazaar').map((bazaar) => {
          const status = getEventStatus(bazaar);
          return (
            <div key={bazaar._id} className="event-card" onClick={() => setSelectedBazaar(bazaar)} style={{ cursor: 'pointer' }}>
              <div className="event-header">
                      <h3>{bazaar.name}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {bazaar.accessControl?.isRestricted && (
                          <span className="restricted-badge" title={`Restricted to ${bazaar.accessControl.allowedUserTypes?.join(', ') || 'certain users'}`}>
                            🔒 Restricted
                          </span>
                        )}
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
                        <span className="event-status" style={{ backgroundColor: status.color }}>
                          {status.text}
                        </span>
                      </div>
              </div>
              <div className="event-details">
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
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderTrips = () => (
    <div className="events-list">
      {filteredTrips.length === 0 ? (
        <div className="no-events">
          <p>{searchTerm || eventTypeFilter !== 'all' ? 'No trips found matching your search criteria.' : 'No trips available at the moment.'}</p>
        </div>
      ) : (
        sortEvents(filteredTrips, 'trip').map((trip) => {
          const status = getEventStatus(trip);
          return (
            <div key={trip._id} className="event-card" onClick={() => setSelectedTrip(trip)} style={{ cursor: 'pointer' }}>
              <div className="event-header">
                  <h3>{trip.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {trip.accessControl?.isRestricted && (
                      <span className="restricted-badge" title={`Restricted to ${trip.accessControl.allowedUserTypes?.join(', ') || 'certain users'}`}>
                        🔒 Restricted
                      </span>
                    )}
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
                    <span className="event-status" style={{ backgroundColor: status.color }}>
                      {status.text}
                    </span>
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
                {status.status === 'registration-open' && 
                 user && 
                 (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor' || user.userType === 'Vendor') &&
                 (!trip.accessControl?.isRestricted || trip.accessControl.allowedUserTypes?.includes(user.userType)) && (
                  <button 
                    className="register-button"
                    onClick={() => handleRegisterClick(trip, 'trip')}
                  >
                    Register
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderWorkshops = () => (
    <div className="events-list">
      {filteredWorkshops.length === 0 ? (
        <div className="no-events">
          <p>{searchTerm || eventTypeFilter !== 'all' ? 'No workshops found matching your search criteria.' : 'No workshops available at the moment.'}</p>
        </div>
      ) : (
        sortEvents(filteredWorkshops, 'workshop').map((workshop) => {
          const status = getEventStatus(workshop);
          return (
            <div key={workshop._id} className="event-card" onClick={() => {
              console.log('Workshop card clicked:', workshop);
              setSelectedWorkshop(workshop);
            }} style={{ cursor: 'pointer' }}>
              <div className="event-header">
                  <h3>{workshop.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {workshop.accessControl?.isRestricted && (
                      <span className="restricted-badge" title={`Restricted to ${workshop.accessControl.allowedUserTypes?.join(', ') || 'certain users'}`}>
                        🔒 Restricted
                      </span>
                    )}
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
                    <span className="event-status" style={{ backgroundColor: status.color }}>
                      {status.text}
                    </span>
                  </div>
              </div>
              <div className="event-details">
                <p><strong>Location:</strong> {workshop.location}</p>
                <p><strong>Faculty:</strong> {workshop.facultyResponsible}</p>
                <p><strong>Capacity:</strong> {workshop.capacity} participants</p>
                <p><strong>Start:</strong> {formatDateTime(workshop.startDateTime)}</p>
                <p><strong>End:</strong> {formatDateTime(workshop.endDateTime)}</p>
                <p><strong>Registration Deadline:</strong> {formatDateTime(workshop.registrationDeadline)}</p>
                <p><strong>Description:</strong> {workshop.shortDescription}</p>
                {workshop.professorsParticipating.length > 0 && (
                  <p><strong>Professors:</strong> {workshop.professorsParticipating.map(p => `${p.firstName} ${p.lastName}`).join(', ')}</p>
                )}
                {status.status === 'registration-open' && 
                 user && 
                 (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor' || user.userType === 'Vendor') &&
                 (!workshop.accessControl?.isRestricted || workshop.accessControl.allowedUserTypes?.includes(user.userType)) && (
                  <button 
                    className="register-button"
                    onClick={() => handleRegisterClick(workshop, 'workshop')}
                  >
                    Register
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderPlatformBooths = () => {
    const BOOTH_LOCATIONS = {
      'north-1': 'North 1', 'north-2': 'North 2', 'north-3': 'North 3',
      'east-1': 'East 1', 'east-2': 'East 2', 'east-3': 'East 3',
      'south-1': 'South 1', 'south-2': 'South 2', 'south-3': 'South 3',
      'west-1': 'West 1', 'west-2': 'West 2', 'west-3': 'West 3'
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const getBoothStatus = (booth) => {
      const now = new Date();
      const start = new Date(booth.startDate);
      const end = new Date(booth.endDate);
      
      if (now < start) {
        return { status: 'upcoming', text: 'Upcoming', color: '#ffc107' };
      } else if (now >= start && now <= end) {
        return { status: 'active', text: 'Active', color: '#28a745' };
      } else {
        return { status: 'ended', text: 'Ended', color: '#6c757d' };
      }
    };

    return (
      <div className="events-list">
        {platformBooths.length === 0 ? (
          <div className="no-events">
            <p>No platform booths available at the moment.</p>
          </div>
        ) : (
          platformBooths.map((booth) => {
            const status = getBoothStatus(booth);
            const vendor = booth.vendor || {};
            const vendorName = vendor.companyName || `${vendor.firstName || ''} ${vendor.lastName || ''}`.trim() || 'Vendor';
            
            return (
              <div 
                key={booth._id} 
                className="event-card" 
                onClick={() => setSelectedBooth(booth)} 
                style={{ cursor: 'pointer' }}
              >
                <div className="event-header">
                  <h3>{BOOTH_LOCATIONS[booth.boothLocation] || booth.boothLocation}</h3>
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                </div>
                <div className="event-details">
                  <p><strong>Vendor:</strong> {vendorName}</p>
                  <p><strong>Booth Size:</strong> {booth.boothSize}</p>
                  <p><strong>Duration:</strong> {booth.duration} week(s)</p>
                  <p><strong>Start Date:</strong> {formatDate(booth.startDate)}</p>
                  <p><strong>End Date:</strong> {formatDate(booth.endDate)}</p>
                  <p><strong>Attendees:</strong> {booth.attendees?.length || 0} person(s)</p>
                  <p style={{ color: '#667eea', fontSize: '14px', marginTop: '8px', fontStyle: 'italic' }}>
                    Click to view vendor details
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="user-dashboard">
        <h2>Dashboard</h2>
        <div className="loading">Loading events...</div>
      </div>
    );
  }

  return (
    <div className="user-dashboard">
      <div className="dashboard-header">
        <h1>Welcome, {user.firstName || user.companyName || user.username}!</h1>
        <p>Your Dashboard - View available events and activities</p>
      </div>

      {/* Search, Filter and Sort Controls */}
      <div className="search-controls">
        <div className="search-section">
          <input
            type="text"
            placeholder="Search events by name, professor, location, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="controls-right">
          <div className="filter-section">
            <select
              value={eventTypeFilter}
              onChange={(e) => setEventTypeFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Event Types</option>
              <option value="bazaars">Bazaars</option>
              <option value="trips">Trips</option>
              <option value="workshops">Workshops</option>
              <option value="conferences">Conferences</option>
              <option value="gymSessions">Gym Sessions</option>
            </select>
          </div>

          <div className="filter-inputs-group">
            <input
              type="text"
              placeholder="Professor"
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
              className="filter-input"
            />

            <input
              type="text"
              placeholder="Location"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="filter-input"
            />

            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="filter-input"
            />

            {user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor' || user.userType === 'Admin') && (
              <div className="sort-control-inline">
                <select className="sort-select" value={sortDirection} onChange={(e) => setSortDirection(e.target.value)}>
                  <option value="asc">Soonest</option>
                  <option value="desc">Latest</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Event Type Tabs */}
      
      <div className="event-tabs">
        <button 
          className={`tab-button ${activeTab === 'bazaars' ? 'active' : ''}`}
          onClick={() => setActiveTab('bazaars')}
        >
          Bazaars ({filteredBazaars.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'trips' ? 'active' : ''}`}
          onClick={() => setActiveTab('trips')}
        >
          Trips ({filteredTrips.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'workshops' ? 'active' : ''}`}
          onClick={() => setActiveTab('workshops')}
        >
          Workshops ({filteredWorkshops.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'gym-calendar' ? 'active' : ''}`}
          onClick={() => setActiveTab('gym-calendar')}
        >
          Gym Calendar
        </button>
        <button 
          className={`tab-button ${activeTab === 'platform-booths' ? 'active' : ''}`}
          onClick={() => setActiveTab('platform-booths')}
        >
          Platform Booths ({platformBooths.length})
        </button>
        {user && user.userType === 'Student' && (
          <button 
            className={`tab-button ${activeTab === 'courts' ? 'active' : ''}`}
            onClick={() => setActiveTab('courts')}
          >
            Sports Courts
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'bazaars' && renderBazaars()}
        {activeTab === 'trips' && renderTrips()}
        {activeTab === 'workshops' && renderWorkshops()}
        {activeTab === 'gym-calendar' && <GymCalendar />}
        {activeTab === 'platform-booths' && renderPlatformBooths()}
        {activeTab === 'courts' && user && user.userType === 'Student' && <CourtsView />}
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Registration Modal */}
      {registeringFor && (
        <div className="modal-overlay" onClick={handleRegistrationCancel}>
          <div className="registration-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Register for {registeringFor.event.name}</h3>
              <button className="close-button" onClick={handleRegistrationCancel}>×</button>
            </div>
            <form onSubmit={handleRegistrationSubmit} className="registration-form">
              <div className="form-group">
                <label htmlFor="name">Full Name *</label>
                <input
                  type="text"
                  id="name"
                  value={registrationData.name}
                  onChange={(e) => setRegistrationData({ ...registrationData, name: e.target.value })}
                  placeholder="Enter your full name"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                  type="email"
                  id="email"
                  value={registrationData.email}
                  onChange={(e) => setRegistrationData({ ...registrationData, email: e.target.value })}
                  placeholder="Enter your email"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="studentStaffId">Student/Staff ID *</label>
                <input
                  type="text"
                  id="studentStaffId"
                  value={registrationData.studentStaffId}
                  onChange={(e) => setRegistrationData({ ...registrationData, studentStaffId: e.target.value })}
                  placeholder="Enter your student or staff ID"
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" onClick={handleRegistrationCancel} className="cancel-button">
                  Cancel
                </button>
                <button type="submit" className="submit-button" disabled={registeringLoading}>
                  {registeringLoading ? 'Registering...' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bazaar Details Modal */}
      <BazaarDetailsModal
        bazaar={selectedBazaar}
        isOpen={!!selectedBazaar}
        onClose={() => setSelectedBazaar(null)}
      />

      {/* Workshop Details Modal */}
      <WorkshopDetailsModal
        workshop={selectedWorkshop}
        isOpen={!!selectedWorkshop}
        onClose={() => setSelectedWorkshop(null)}
      />

      {/* Trip Details Modal */}
      <TripDetailsModal
        trip={selectedTrip}
        isOpen={!!selectedTrip}
        onClose={() => setSelectedTrip(null)}
      />

      {/* Booth Details Modal */}
      <BoothDetailsModal
        booth={selectedBooth}
        isOpen={!!selectedBooth}
        onClose={() => setSelectedBooth(null)}
      />
    </div>
  );
};

export default UserDashboard;
