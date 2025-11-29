import React, { useState, useEffect } from 'react';
import { eventAPI, favoritesAPI, paymentAPI } from '../services/api';
import GymCalendar from './GymCalendar';
import BazaarDetailsModal from './BazaarDetailsModal';
import BoothDetailsModal from './BoothDetailsModal';
import CourtsView from './CourtsView';
import MyRegistrations from './MyRegistrations';
import Notifications from './Notifications';
import LoyaltyPartners from './LoyaltyPartners';
import VendorPolls from './VendorPolls';
import './UserDashboard.css';

const UserDashboard = ({ user }) => {
  const [events, setEvents] = useState({
    bazaars: [],
    trips: [],
    workshops: []
  });
  const [platformBooths, setPlatformBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  // High-level dashboard sections (events, registrations, favorites, etc.)
  const [activeTab, setActiveTab] = useState('events');
  const [searchTerm, setSearchTerm] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [registeringFor, setRegisteringFor] = useState(null); // { event, type }
  const [registrationData, setRegistrationData] = useState({
    name: '',
    email: '',
    studentStaffId: ''
  });
  const [registeringLoading, setRegisteringLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [favorites, setFavorites] = useState({
    bazaars: [],
    trips: [],
    workshops: [],
    conferences: []
  });
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [wallet, setWallet] = useState({ balance: 0, transactions: [] });
  const [walletLoading, setWalletLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('stripe'); // 'stripe' or 'wallet'

  useEffect(() => {
    loadPublicEvents();
    loadPlatformBooths();
    if (user) {
      loadFavorites();
      loadWallet();
      // Pre-fill user data if logged in
      setRegistrationData({
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email || '',
        studentStaffId: user.username || ''
      });
    }
  }, [user]);

  const loadPublicEvents = async () => {
    try {
      setLoading(true);
      // For now, we'll load all events. In a real app, you'd have a public events endpoint
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await eventAPI.getAllEvents(token);
          
          // Filter out past/archived events (only show upcoming/ongoing events)
          const now = new Date();
          const filteredData = {
            bazaars: (response.data.bazaars || []).filter(event => new Date(event.endDateTime) >= now),
            trips: (response.data.trips || []).filter(event => new Date(event.endDateTime) >= now),
            workshops: (response.data.workshops || []).filter(event => new Date(event.endDateTime) >= now),
            conferences: (response.data.conferences || []).filter(event => new Date(event.endDateTime) >= now),
            gymSessions: (response.data.gymSessions || []).filter(event => new Date(event.endDateTime) >= now)
          };
          
          setEvents(filteredData);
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

  const loadFavorites = async () => {
    try {
      setFavoritesLoading(true);
      const token = localStorage.getItem('token');
      if (token) {
        const response = await favoritesAPI.getFavorites(token);
        console.log('Favorites response:', response);
        console.log('Favorites data:', response.data);
        
        // Filter out past/archived events from favorites (only show upcoming/ongoing)
        const now = new Date();
        const filteredFavorites = {};
        
        Object.keys(response.data).forEach(key => {
          filteredFavorites[key] = (response.data[key] || []).filter(event => {
            return event && new Date(event.endDateTime) >= now;
          });
        });
        
        setFavorites(filteredFavorites);
        
        // Create a Set of favorite IDs for quick lookup
        const ids = new Set();
        Object.values(filteredFavorites).flat().forEach(event => {
          console.log('Adding to favoriteIds:', event._id);
          ids.add(event._id);
        });
        console.log('Final favoriteIds Set:', ids);
        setFavoriteIds(ids);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setFavoritesLoading(false);
    }
  };

  const loadWallet = async () => {
    try {
      setWalletLoading(true);
      const token = localStorage.getItem('token');
      if (token) {
        const response = await paymentAPI.getWallet(token);
        if (response.success) {
          setWallet(response.data);
        }
      }
    } catch (error) {
      console.error('Error loading wallet:', error);
    } finally {
      setWalletLoading(false);
    }
  };

  const handleToggleFavorite = async (eventType, eventId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setMessage({ type: 'error', text: 'Please login to save favorites' });
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
        return;
      }

      console.log('Toggle favorite - eventType:', eventType, 'eventId:', eventId);
      console.log('Current favoriteIds:', favoriteIds);
      const isFavorited = favoriteIds.has(eventId);
      console.log('Is currently favorited:', isFavorited);
      
      if (isFavorited) {
        console.log('Removing from favorites...');
        await favoritesAPI.removeFromFavorites(eventType, eventId, token);
        setMessage({ type: 'success', text: 'Removed from favorites' });
      } else {
        console.log('Adding to favorites...');
        await favoritesAPI.addToFavorites(eventType, eventId, token);
        setMessage({ type: 'success', text: 'Added to favorites' });
      }
      
      // Reload favorites
      console.log('Reloading favorites...');
      await loadFavorites();
      setTimeout(() => setMessage({ type: '', text: '' }), 2000);
    } catch (error) {
      console.error('Toggle favorite error:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to update favorites' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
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

  // Filter and sort events based on search term, event type, and sort order
  const filterEvents = (eventList, eventType) => {
    let filtered = eventList.filter(event => {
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

    // Sort the filtered events
    if (sortBy === 'date-asc') {
      filtered.sort((a, b) => new Date(a.startDateTime) - new Date(b.startDateTime));
    } else if (sortBy === 'date-desc') {
      filtered.sort((a, b) => new Date(b.startDateTime) - new Date(a.startDateTime));
    } else if (sortBy === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'name-desc') {
      filtered.sort((a, b) => b.name.localeCompare(a.name));
    }

    return filtered;
  };

  const handleRegisterClick = (event, type) => {
    const status = getEventStatus(event);
    if (status.status !== 'registration-open') {
      setMessage({ type: 'error', text: 'Registration is not open for this event' });
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      return;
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
      const event = registeringFor.event;
      const eventType = registeringFor.type;
      
      // Check if event requires payment (trips have price, workshops have requiredBudget)
      const price = eventType === 'trip' ? event.price : (event.requiredBudget || 0);
      
      if (price > 0) {
        // Event requires payment
        if (paymentMethod === 'wallet') {
          // Pay from wallet
          if (wallet.balance < price) {
            setMessage({ type: 'error', text: `Insufficient wallet balance. You have ${wallet.balance} EGP but need ${price} EGP.` });
            setTimeout(() => setMessage({ type: '', text: '' }), 5000);
            setRegisteringLoading(false);
            return;
          }
          
          const response = await paymentAPI.payFromWallet(
            event._id,
            eventType,
            registrationData,
            token
          );
          
          setMessage({ type: 'success', text: response.message || 'Payment successful! You are registered.' });
          setRegisteringFor(null);
          await loadWallet(); // Reload wallet to show updated balance
          await loadPublicEvents(); // Reload events
          setTimeout(() => setMessage({ type: '', text: '' }), 5000);
        } else {
          // Pay with Stripe (card)
          const response = await paymentAPI.createCheckoutSession(
            event._id,
            eventType,
            registrationData,
            token
          );
          
          if (response.success && response.data.url) {
            // Redirect to Stripe checkout
            window.location.href = response.data.url;
          } else {
            throw new Error('Failed to create payment session');
          }
        }
      } else {
        // Free event - register directly
        if (eventType === 'workshop') {
          await eventAPI.registerForWorkshop(event._id, registrationData, token);
        } else if (eventType === 'trip') {
          await eventAPI.registerForTrip(event._id, registrationData, token);
        }
        
        setMessage({ type: 'success', text: `Successfully registered for ${event.name}!` });
        setRegisteringFor(null);
        setTimeout(() => setMessage({ type: '', text: '' }), 5000);
      }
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
  const filteredBazaars = filterEvents(events.bazaars, 'bazaars');
  const filteredTrips = filterEvents(events.trips, 'trips');
  const filteredWorkshops = filterEvents(events.workshops, 'workshops');

  const renderBazaars = () => (
    <div className="events-list">
      {filteredBazaars.length === 0 ? (
        <div className="no-events">
          <p>{searchTerm || eventTypeFilter !== 'all' ? 'No bazaars found matching your search criteria.' : 'No bazaars available at the moment.'}</p>
        </div>
      ) : (
        filteredBazaars.map((bazaar) => {
          const status = getEventStatus(bazaar);
          return (
            <div key={bazaar._id} className="event-card" style={{ cursor: 'pointer' }}>
              <div className="event-header">
                <h3 onClick={() => setSelectedBazaar(bazaar)} style={{ flex: 1 }}>{bazaar.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  {user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
                    <button
                      className={`favorite-btn ${favoriteIds.has(bazaar._id) ? 'favorited' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite('bazaar', bazaar._id);
                      }}
                      title={favoriteIds.has(bazaar._id) ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {favoriteIds.has(bazaar._id) ? '★' : '☆'}
                    </button>
                  )}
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
        filteredTrips.map((trip) => {
          const status = getEventStatus(trip);
          return (
            <div key={trip._id} className="event-card">
              <div className="event-header">
                <h3 style={{ flex: 1 }}>{trip.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  {user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
                    <button
                      className={`favorite-btn ${favoriteIds.has(trip._id) ? 'favorited' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite('trip', trip._id);
                      }}
                      title={favoriteIds.has(trip._id) ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {favoriteIds.has(trip._id) ? '★' : '☆'}
                    </button>
                  )}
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
                 (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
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
        filteredWorkshops.map((workshop) => {
          const status = getEventStatus(workshop);
          return (
            <div key={workshop._id} className="event-card">
              <div className="event-header">
                <h3 style={{ flex: 1 }}>{workshop.name}</h3>
                <div className="event-header-actions">
                  <span className="event-status" style={{ backgroundColor: status.color }}>
                    {status.text}
                  </span>
                  {user && (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
                    <button
                      className={`favorite-btn ${favoriteIds.has(workshop._id) ? 'favorited' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite('workshop', workshop._id);
                      }}
                      title={favoriteIds.has(workshop._id) ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {favoriteIds.has(workshop._id) ? '★' : '☆'}
                    </button>
                  )}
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
                 (user.userType === 'Student' || user.userType === 'Staff' || user.userType === 'TeacherAssistant' || user.userType === 'Professor') && (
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

  const isAcademicUser = user && (
    user.userType === 'Student' ||
    user.userType === 'Staff' ||
    user.userType === 'TeacherAssistant' ||
    user.userType === 'Professor'
  );

  const getUserInitials = () => {
    if (user.firstName || user.lastName) {
      const first = user.firstName ? user.firstName.charAt(0) : '';
      const last = user.lastName ? user.lastName.charAt(0) : '';
      return (first + last).toUpperCase() || 'U';
    }
    if (user.companyName) {
      return user.companyName.charAt(0).toUpperCase();
    }
    return (user.username || 'U').charAt(0).toUpperCase();
  };

  if (loading) {
    return (
      <div className="user-dashboard">
        <div className="dashboard-shell">
          <div className="dashboard-main">
            <h2>Dashboard</h2>
            <div className="loading">Loading events...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="user-dashboard">
      <div className="dashboard-shell">
        {/* Sidebar navigation */}
        <aside className="dashboard-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-avatar">{getUserInitials()}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-name">
                {user.firstName || user.companyName || user.username}
              </div>
              <div className="sidebar-role">
                {user.userType}
              </div>
            </div>
          </div>
          <nav className="sidebar-nav">
            <button
              className={`sidebar-link ${activeTab === 'events' ? 'active' : ''}`}
              onClick={() => setActiveTab('events')}
            >
              All Events
            </button>
            {isAcademicUser && (
              <>
                <button
                  className={`sidebar-link ${activeTab === 'my-registrations' ? 'active' : ''}`}
                  onClick={() => setActiveTab('my-registrations')}
                >
                  My Registrations
                </button>
                <button
                  className={`sidebar-link ${activeTab === 'favorites' ? 'active' : ''}`}
                  onClick={() => setActiveTab('favorites')}
                >
                  ★ Favorites
                </button>
              </>
            )}
            <button
              className={`sidebar-link ${activeTab === 'platform-booths' ? 'active' : ''}`}
              onClick={() => setActiveTab('platform-booths')}
            >
              Platform Booths
            </button>
            <button
              className={`sidebar-link ${activeTab === 'gym-calendar' ? 'active' : ''}`}
              onClick={() => setActiveTab('gym-calendar')}
            >
              Gym Calendar
            </button>
            <button
              className={`sidebar-link ${activeTab === 'vendor-polls' ? 'active' : ''}`}
              onClick={() => setActiveTab('vendor-polls')}
            >
              🗳️ Vendor Polls
            </button>
            <button
              className={`sidebar-link ${activeTab === 'loyalty-partners' ? 'active' : ''}`}
              onClick={() => setActiveTab('loyalty-partners')}
            >
              🎁 Loyalty Partners
            </button>
            {user && user.userType === 'Student' && (
              <button
                className={`sidebar-link ${activeTab === 'courts' ? 'active' : ''}`}
                onClick={() => setActiveTab('courts')}
              >
                Sports Courts
              </button>
            )}
          </nav>

          {/* Wallet Display for Academic Users */}
          {isAcademicUser && (
            <div className="sidebar-wallet">
              <div className="wallet-header">
                <span className="wallet-icon">💰</span>
                <span className="wallet-title">My Wallet</span>
              </div>
              {walletLoading ? (
                <div className="wallet-loading">Loading...</div>
              ) : (
                <div className="wallet-balance">
                  {wallet.balance.toFixed(2)} EGP
                </div>
              )}
            </div>
          )}
        </aside>

        {/* Main content area */}
        <div className="dashboard-main">
          <div className="dashboard-header">
            <div>
              <h1>Welcome, {user.firstName || user.companyName || user.username}!</h1>
              <p>Browse events, manage your registrations, and keep track of your favorites.</p>
            </div>
            <Notifications />
          </div>

          {/* All Events view */}
          {activeTab === 'events' && (
            <>
              {/* Search and Filter Controls */}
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
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="filter-select"
                    style={{ marginLeft: '10px' }}
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="name-asc">Name (A-Z)</option>
                    <option value="name-desc">Name (Z-A)</option>
                  </select>
                </div>
              </div>

              <div className="events-sections">
                {(eventTypeFilter === 'all' || eventTypeFilter === 'bazaars') && (
                  <section className="events-section">
                    <div className="section-header">
                      <h2>Bazaars</h2>
                      <span className="section-count">{filteredBazaars.length}</span>
                    </div>
                    {renderBazaars()}
                  </section>
                )}

                {(eventTypeFilter === 'all' || eventTypeFilter === 'trips') && (
                  <section className="events-section">
                    <div className="section-header">
                      <h2>Trips</h2>
                      <span className="section-count">{filteredTrips.length}</span>
                    </div>
                    {renderTrips()}
                  </section>
                )}

                {(eventTypeFilter === 'all' || eventTypeFilter === 'workshops') && (
                  <section className="events-section">
                    <div className="section-header">
                      <h2>Workshops</h2>
                      <span className="section-count">{filteredWorkshops.length}</span>
                    </div>
                    {renderWorkshops()}
                  </section>
                )}
              </div>
            </>
          )}

          {activeTab === 'my-registrations' && <MyRegistrations />}

          {activeTab === 'favorites' && (
            <div className="favorites-content">
              <h2>My Favorite Events</h2>
              {favoritesLoading ? (
                <div className="loading">Loading favorites...</div>
              ) : (
                <>
                  {favorites.bazaars.length === 0 && favorites.trips.length === 0 && favorites.workshops.length === 0 && favorites.conferences.length === 0 ? (
                    <div className="no-events">
                      <p>You haven't saved any favorites yet. Click the ★ icon on any event to save it!</p>
                    </div>
                  ) : (
                    <>
                      {favorites.bazaars.length > 0 && (
                        <div className="favorites-section">
                          <h3>Bazaars</h3>
                          <div className="events-list">
                            {favorites.bazaars.map(bazaar => {
                              const status = getEventStatus(bazaar);
                              return (
                                <div key={bazaar._id} className="event-card" onClick={() => setSelectedBazaar(bazaar)} style={{ cursor: 'pointer' }}>
                                  <div className="event-header">
                                    <h3 style={{ flex: 1 }}>{bazaar.name}</h3>
                                    <div className="event-header-actions">
                                      <span className="event-status" style={{ backgroundColor: status.color }}>
                                        {status.text}
                                      </span>
                                      <button
                                        className="favorite-btn favorited"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleFavorite('bazaar', bazaar._id);
                                        }}
                                        title="Remove from favorites"
                                      >
                                        ★
                                      </button>
                                    </div>
                                  </div>
                                  <div className="event-details">
                                    <p><strong>Location:</strong> {bazaar.location}</p>
                                    <p><strong>Start:</strong> {formatDateTime(bazaar.startDateTime)}</p>
                                    <p><strong>End:</strong> {formatDateTime(bazaar.endDateTime)}</p>
                                    <p><strong>Description:</strong> {bazaar.shortDescription}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {favorites.trips.length > 0 && (
                        <div className="favorites-section">
                          <h3>Trips</h3>
                          <div className="events-list">
                            {favorites.trips.map(trip => {
                              const status = getEventStatus(trip);
                              return (
                                <div key={trip._id} className="event-card">
                                  <div className="event-header">
                                    <h3 style={{ flex: 1 }}>{trip.name}</h3>
                                    <div className="event-header-actions">
                                      <span className="event-status" style={{ backgroundColor: status.color }}>
                                        {status.text}
                                      </span>
                                      <button
                                        className="favorite-btn favorited"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleFavorite('trip', trip._id);
                                        }}
                                        title="Remove from favorites"
                                      >
                                        ★
                                      </button>
                                    </div>
                                  </div>
                                  <div className="event-details">
                                    <p><strong>Location:</strong> {trip.location}</p>
                                    <p><strong>Price:</strong> {trip.price} EGP</p>
                                    <p><strong>Start:</strong> {formatDateTime(trip.startDateTime)}</p>
                                    <p><strong>End:</strong> {formatDateTime(trip.endDateTime)}</p>
                                    <p><strong>Description:</strong> {trip.shortDescription}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {favorites.workshops.length > 0 && (
                        <div className="favorites-section">
                          <h3>Workshops</h3>
                          <div className="events-list">
                            {favorites.workshops.map(workshop => {
                              const status = getEventStatus(workshop);
                              return (
                                <div key={workshop._id} className="event-card">
                                  <div className="event-header">
                                    <h3 style={{ flex: 1 }}>{workshop.name}</h3>
                                    <div className="event-header-actions">
                                      <span className="event-status" style={{ backgroundColor: status.color }}>
                                        {status.text}
                                      </span>
                                      <button
                                        className="favorite-btn favorited"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleFavorite('workshop', workshop._id);
                                        }}
                                        title="Remove from favorites"
                                      >
                                        ★
                                      </button>
                                    </div>
                                  </div>
                                  <div className="event-details">
                                    <p><strong>Location:</strong> {workshop.location}</p>
                                    <p><strong>Start:</strong> {formatDateTime(workshop.startDateTime)}</p>
                                    <p><strong>End:</strong> {formatDateTime(workshop.endDateTime)}</p>
                                    <p><strong>Description:</strong> {workshop.shortDescription}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {favorites.conferences.length > 0 && (
                        <div className="favorites-section">
                          <h3>Conferences</h3>
                          <div className="events-list">
                            {favorites.conferences.map(conference => (
                              <div key={conference._id} className="event-card">
                                <div className="event-header">
                                  <h3 style={{ flex: 1 }}>{conference.name}</h3>
                                  <button
                                    className="favorite-btn favorited"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleFavorite('conference', conference._id);
                                    }}
                                    title="Remove from favorites"
                                  >
                                    ★
                                  </button>
                                </div>
                                <div className="event-details">
                                  <p><strong>Location:</strong> {conference.location}</p>
                                  <p><strong>Start:</strong> {formatDateTime(conference.startDateTime)}</p>
                                  <p><strong>End:</strong> {formatDateTime(conference.endDateTime)}</p>
                                  <p><strong>Description:</strong> {conference.shortDescription}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'platform-booths' && renderPlatformBooths()}

          {activeTab === 'gym-calendar' && <GymCalendar user={user} />}

          {activeTab === 'vendor-polls' && <VendorPolls user={user} />}

          {activeTab === 'loyalty-partners' && <LoyaltyPartners user={user} />}

          {activeTab === 'courts' && user && user.userType === 'Student' && <CourtsView user={user} />}
        </div>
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

              {/* Payment Options - Show if event requires payment */}
              {(() => {
                const price = registeringFor.type === 'trip' ? registeringFor.event.price : (registeringFor.event.requiredBudget || 0);
                if (price > 0) {
                  return (
                    <div className="payment-section">
                      <div className="payment-info">
                        <strong>Event Price:</strong> {price} EGP
                      </div>
                      <div className="payment-methods">
                        <label className="payment-method-label">Choose Payment Method:</label>
                        <div className="payment-options">
                          <label className={`payment-option ${paymentMethod === 'stripe' ? 'selected' : ''}`}>
                            <input
                              type="radio"
                              name="paymentMethod"
                              value="stripe"
                              checked={paymentMethod === 'stripe'}
                              onChange={(e) => setPaymentMethod(e.target.value)}
                            />
                            <div className="payment-option-content">
                              <span className="payment-icon">💳</span>
                              <div>
                                <div className="payment-option-title">Credit/Debit Card</div>
                                <div className="payment-option-desc">Pay with Stripe</div>
                              </div>
                            </div>
                          </label>
                          <label className={`payment-option ${paymentMethod === 'wallet' ? 'selected' : ''}`}>
                            <input
                              type="radio"
                              name="paymentMethod"
                              value="wallet"
                              checked={paymentMethod === 'wallet'}
                              onChange={(e) => setPaymentMethod(e.target.value)}
                            />
                            <div className="payment-option-content">
                              <span className="payment-icon">💰</span>
                              <div>
                                <div className="payment-option-title">Wallet</div>
                                <div className="payment-option-desc">
                                  Balance: {wallet.balance.toFixed(2)} EGP
                                  {wallet.balance < price && <span className="insufficient-balance"> (Insufficient)</span>}
                                </div>
                              </div>
                            </div>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="modal-actions">
                <button type="button" onClick={handleRegistrationCancel} className="cancel-button">
                  Cancel
                </button>
                <button type="submit" className="submit-button" disabled={registeringLoading}>
                  {registeringLoading ? 'Processing...' : 
                    (() => {
                      const price = registeringFor.type === 'trip' ? registeringFor.event.price : (registeringFor.event.requiredBudget || 0);
                      if (price > 0) {
                        return paymentMethod === 'stripe' ? 'Proceed to Payment' : 'Pay from Wallet';
                      }
                      return 'Register';
                    })()
                  }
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
