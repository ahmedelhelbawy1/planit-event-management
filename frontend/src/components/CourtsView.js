import React, { useState, useEffect } from 'react';
import { courtAPI } from '../services/api';
import './CourtsView.css';

const CourtsView = ({ user }) => {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [reservations, setReservations] = useState({ upcoming: [], past: [] });
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [activeTab, setActiveTab] = useState('courts'); // 'courts' or 'reservations'
  const [reservingSlot, setReservingSlot] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [modalSelectedDate, setModalSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    loadCourts();
    if (user && user.userType === 'Student') {
      loadReservations();
    }
  }, [selectedType, selectedDate, user]);

  const loadCourts = async (dateOverride = null) => {
    try {
      setLoading(true);
      const type = selectedType === 'all' ? null : selectedType;
      const date = dateOverride || selectedDate || null;
      const response = await courtAPI.getCourts(type, date);
      setCourts(response.data.courts);
    } catch (error) {
      console.error('Error loading courts:', error);
      setCourts([]);
    } finally {
      setLoading(false);
    }
  };

  const loadReservations = async () => {
    try {
      setLoadingReservations(true);
      const token = localStorage.getItem('token');
      const response = await courtAPI.getMyReservations(token);
      setReservations(response.data);
    } catch (error) {
      console.error('Error loading reservations:', error);
      setReservations({ upcoming: [], past: [] });
    } finally {
      setLoadingReservations(false);
    }
  };

  const handleReserveSlot = async (court, slot) => {
    if (!user || user.userType !== 'Student') {
      showMessage('error', 'Only students can reserve courts');
      return;
    }

    // Use modalSelectedDate if slot doesn't have a date (from timeSlots)
    const reservationDate = slot.date || modalSelectedDate;
    
    if (!window.confirm(`Reserve ${court.name} on ${formatDate(reservationDate)} from ${formatTime(slot.startTime)} to ${formatTime(slot.endTime)}?`)) {
      return;
    }

    try {
      setReservingSlot(`${court._id}_${reservationDate}_${slot.startTime}_${slot.endTime}`);
      const token = localStorage.getItem('token');
      await courtAPI.reserveCourt(court._id, reservationDate, slot.startTime, slot.endTime, token);
      showMessage('success', 'Court reserved successfully!');
      await loadCourts();
      await loadReservations();
      // Reload courts with the selected date to refresh availability
      const type = selectedType === 'all' ? null : selectedType;
      const response = await courtAPI.getCourts(type, modalSelectedDate);
      setCourts(response.data.courts);
      // Update selected court with new data
      const updatedCourt = response.data.courts.find(c => c._id === court._id);
      if (updatedCourt) {
        setSelectedCourt(updatedCourt);
      }
    } catch (error) {
      showMessage('error', error.message || 'Failed to reserve court');
    } finally {
      setReservingSlot(null);
    }
  };

  const handleCancelReservation = async (reservationId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await courtAPI.cancelReservation(reservationId, token);
      showMessage('success', 'Reservation cancelled successfully!');
      await loadCourts();
      await loadReservations();
    } catch (error) {
      showMessage('error', error.message || 'Failed to cancel reservation');
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getCourtIcon = (type) => {
    const icons = {
      Basketball: '🏀',
      Tennis: '🎾',
      Football: '⚽'
    };
    return icons[type] || '🏟️';
  };

  const getTypeColor = (type) => {
    const colors = {
      Basketball: '#ff6b35',
      Tennis: '#4ecdc4',
      Football: '#2ecc71'
    };
    return colors[type] || '#667eea';
  };

  const getAvailableSlots = (court) => {
    // If availabilitySlots exist (from API), use them; otherwise use timeSlots
    if (court.availabilitySlots) {
      return court.availabilitySlots.filter(slot => slot.isAvailable && !slot.isReserved) || [];
    }
    return court.timeSlots || [];
  };

  const getUnavailableSlots = (court) => {
    // If availabilitySlots exist (from API), use them
    if (court.availabilitySlots) {
      return court.availabilitySlots.filter(slot => !slot.isAvailable || slot.isReserved) || [];
    }
    return [];
  };

  const handleCourtClick = (court) => {
    setSelectedCourt(court);
    setShowDetailsModal(true);
  };

  const renderDetailsModal = () => {
    if (!showDetailsModal || !selectedCourt) return null;

    // Use availabilitySlots if available (from API with date filter), otherwise use timeSlots
    const slots = selectedCourt.availabilitySlots || selectedCourt.timeSlots || [];
    const availableSlots = slots.filter(slot => slot.isAvailable !== false && !slot.isReserved);
    const unavailableSlots = slots.filter(slot => slot.isAvailable === false || slot.isReserved);

    // Group slots by date (if availabilitySlots have dates) or show all for selected date
    const slotsByDate = {};
    if (selectedCourt.availabilitySlots && selectedCourt.availabilitySlots.length > 0) {
      // Slots already have dates from API
      selectedCourt.availabilitySlots.forEach(slot => {
        const dateKey = new Date(slot.date).toDateString();
        if (!slotsByDate[dateKey]) {
          slotsByDate[dateKey] = { available: [], unavailable: [] };
        }
        if (slot.isAvailable && !slot.isReserved) {
          slotsByDate[dateKey].available.push(slot);
        } else {
          slotsByDate[dateKey].unavailable.push(slot);
        }
      });
    } else {
      // Use timeSlots - show for selected date or today
      const displayDate = selectedDate || new Date().toISOString().split('T')[0];
      const dateKey = new Date(displayDate).toDateString();
      slotsByDate[dateKey] = { available: [], unavailable: [] };
      
      // For timeSlots, we need to check reservations for the selected date
      slots.forEach(slot => {
        // Create a slot object with the selected date
        const slotWithDate = {
          ...slot,
          date: displayDate
        };
        // We'll mark as available/unavailable based on reservations when rendering
        slotsByDate[dateKey].available.push(slotWithDate);
      });
    }

    return (
      <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
        <div className="court-details-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <div className="header-content">
              <span className="court-icon-large">{getCourtIcon(selectedCourt.type)}</span>
              <h2>{selectedCourt.name}</h2>
              <span className="court-type-badge" style={{ backgroundColor: getTypeColor(selectedCourt.type) }}>
                {selectedCourt.type}
              </span>
            </div>
            <button className="close-button" onClick={() => setShowDetailsModal(false)}>×</button>
          </div>

          <div className="modal-body">
            <div className="court-info-section">
              <h3>Court Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <strong>Location:</strong>
                  <span>{selectedCourt.location}</span>
                </div>
                <div className="info-item">
                  <strong>Capacity:</strong>
                  <span>{selectedCourt.capacity} people</span>
                </div>
                <div className="info-item">
                  <strong>Type:</strong>
                  <span>{selectedCourt.type}</span>
                </div>
              </div>
              {selectedCourt.description && (
                <div className="description">
                  <strong>Description:</strong>
                  <p>{selectedCourt.description}</p>
                </div>
              )}
              {selectedCourt.facilities && selectedCourt.facilities.length > 0 && (
                <div className="facilities">
                  <strong>Facilities:</strong>
                  <div className="facilities-list">
                    {selectedCourt.facilities.map((facility, index) => (
                      <span key={index} className="facility-badge">✓ {facility}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="availability-section">
              <h3>Availability Schedule</h3>
              
              {/* Date Picker for Reservation */}
              {user && user.userType === 'Student' && (
                <div className="date-picker-section">
                  <label htmlFor="reservation-date">Select Date for Reservation:</label>
                  <input
                    type="date"
                    id="reservation-date"
                    value={modalSelectedDate}
                    onChange={async (e) => {
                      const newDate = e.target.value;
                      setModalSelectedDate(newDate);
                      // Reload courts with new date to get updated availability
                      try {
                        const type = selectedType === 'all' ? null : selectedType;
                        const response = await courtAPI.getCourts(type, newDate);
                        setCourts(response.data.courts);
                        // Update selected court with new data
                        const updatedCourt = response.data.courts.find(c => c._id === selectedCourt._id);
                        if (updatedCourt) {
                          setSelectedCourt(updatedCourt);
                        }
                      } catch (error) {
                        console.error('Error loading courts:', error);
                      }
                    }}
                    min={new Date().toISOString().split('T')[0]}
                    className="reservation-date-input"
                  />
                </div>
              )}

              <div className="availability-summary">
                <div className="summary-card available">
                  <span className="summary-count">{availableSlots.length}</span>
                  <span className="summary-label">Available Slots</span>
                </div>
                <div className="summary-card unavailable">
                  <span className="summary-count">{unavailableSlots.length}</span>
                  <span className="summary-label">Booked Slots</span>
                </div>
              </div>

              <div className="slots-by-date">
                {Object.keys(slotsByDate).sort().map((dateKey, dateIndex) => {
                  const dateSlots = slotsByDate[dateKey];
                  return (
                    <div key={dateIndex} className="date-section">
                      <h4 className="date-header">{formatDate(dateKey)}</h4>
                      <div className="time-slots">
                        {dateSlots.available.map((slot, slotIndex) => {
                          const slotKey = `${selectedCourt._id}_${slot.date}_${slot.startTime}_${slot.endTime}`;
                          const isReserving = reservingSlot === slotKey;
                          const isReserved = slot.isReserved;
                          
                          return (
                            <div key={slotIndex} className={`time-slot ${isReserved ? 'reserved-slot' : 'available-slot'}`}>
                              <span className="slot-time">
                                {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                              </span>
                              {isReserved ? (
                                <span className="slot-status">✗ Reserved</span>
                              ) : user && user.userType === 'Student' ? (
                                <button
                                  className="reserve-btn"
                                  onClick={() => handleReserveSlot(selectedCourt, slot)}
                                  disabled={isReserving}
                                >
                                  {isReserving ? 'Reserving...' : 'Reserve'}
                                </button>
                              ) : (
                                <span className="slot-status">✓ Available</span>
                              )}
                            </div>
                          );
                        })}
                        {dateSlots.unavailable.map((slot, slotIndex) => (
                          <div key={slotIndex} className="time-slot unavailable-slot">
                            <span className="slot-time">
                              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                            </span>
                            <span className="slot-status">✗ Booked</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button className="close-btn" onClick={() => setShowDetailsModal(false)}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="courts-view">
        <div className="loading">Loading courts...</div>
      </div>
    );
  }

  const renderReservationsTab = () => {
    if (!user || user.userType !== 'Student') {
      return null;
    }

    return (
      <div className="reservations-tab">
        <h3>My Reservations</h3>
        
        {message.text && (
          <div className={`reservation-message ${message.type}`}>
            {message.text}
          </div>
        )}

        {loadingReservations ? (
          <div className="loading">Loading reservations...</div>
        ) : (
          <>
            <div className="reservations-section">
              <h4>Upcoming Reservations</h4>
              {reservations.upcoming.length === 0 ? (
                <p className="no-reservations">No upcoming reservations</p>
              ) : (
                <div className="reservations-list">
                  {reservations.upcoming.map((reservation) => (
                    <div key={reservation._id} className="reservation-card">
                      <div className="reservation-header">
                        <span className="reservation-icon">{getCourtIcon(reservation.court.type)}</span>
                        <div className="reservation-info">
                          <h5>{reservation.court.name}</h5>
                          <span className="reservation-type" style={{ color: getTypeColor(reservation.court.type) }}>
                            {reservation.court.type}
                          </span>
                        </div>
                      </div>
                      <div className="reservation-details">
                        <div className="reservation-detail">
                          <strong>📍 Location:</strong>
                          <span>{reservation.court.location}</span>
                        </div>
                        <div className="reservation-detail">
                          <strong>📅 Date:</strong>
                          <span>{formatDate(reservation.date)}</span>
                        </div>
                        <div className="reservation-detail">
                          <strong>⏰ Time:</strong>
                          <span>{formatTime(reservation.startTime)} - {formatTime(reservation.endTime)}</span>
                        </div>
                      </div>
                      <button
                        className="cancel-reservation-btn"
                        onClick={() => handleCancelReservation(reservation._id)}
                      >
                        Cancel Reservation
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="reservations-section">
              <h4>Past Reservations</h4>
              {reservations.past.length === 0 ? (
                <p className="no-reservations">No past reservations</p>
              ) : (
                <div className="reservations-list">
                  {reservations.past.map((reservation) => (
                    <div key={reservation._id} className="reservation-card past">
                      <div className="reservation-header">
                        <span className="reservation-icon">{getCourtIcon(reservation.court.type)}</span>
                        <div className="reservation-info">
                          <h5>{reservation.court.name}</h5>
                          <span className="reservation-type" style={{ color: getTypeColor(reservation.court.type) }}>
                            {reservation.court.type}
                          </span>
                        </div>
                      </div>
                      <div className="reservation-details">
                        <div className="reservation-detail">
                          <strong>📍 Location:</strong>
                          <span>{reservation.court.location}</span>
                        </div>
                        <div className="reservation-detail">
                          <strong>📅 Date:</strong>
                          <span>{formatDate(reservation.date)}</span>
                        </div>
                        <div className="reservation-detail">
                          <strong>⏰ Time:</strong>
                          <span>{formatTime(reservation.startTime)} - {formatTime(reservation.endTime)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="courts-view">
      <div className="courts-header">
        <h2>Campus Sports Courts</h2>
        <p>Browse available sports facilities and their schedules</p>
      </div>

      {/* Tabs for Students */}
      {user && user.userType === 'Student' && (
        <div className="courts-tabs">
          <button
            className={`tab-button ${activeTab === 'courts' ? 'active' : ''}`}
            onClick={() => setActiveTab('courts')}
          >
            🏟️ Courts
          </button>
          <button
            className={`tab-button ${activeTab === 'reservations' ? 'active' : ''}`}
            onClick={() => setActiveTab('reservations')}
          >
            📅 Reservations
          </button>
        </div>
      )}

      {message.text && activeTab === 'courts' && (
        <div className={`court-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {activeTab === 'reservations' ? (
        renderReservationsTab()
      ) : (
        <>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label>Court Type:</label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Courts</option>
            <option value="Basketball">🏀 Basketball</option>
            <option value="Tennis">🎾 Tennis</option>
            <option value="Football">⚽ Football</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Filter by Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            className="filter-date"
          />
          {selectedDate && (
            <button className="clear-date" onClick={() => setSelectedDate('')}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Courts Grid */}
      <div className="courts-grid">
        {courts.length === 0 ? (
          <div className="no-courts">
            <p>No courts found matching your criteria.</p>
          </div>
        ) : (
          courts.map((court) => {
            const availableSlots = getAvailableSlots(court);
            const totalSlots = court.availabilitySlots?.length || 0;
            
            return (
              <div
                key={court._id}
                className="court-card"
                onClick={() => handleCourtClick(court)}
              >
                <div className="court-card-header">
                  <span className="court-icon">{getCourtIcon(court.type)}</span>
                  <div className="court-title">
                    <h3>{court.name}</h3>
                    <span className="court-type" style={{ color: getTypeColor(court.type) }}>
                      {court.type}
                    </span>
                  </div>
                </div>

                <div className="court-card-body">
                  <div className="court-detail">
                    <strong>📍 Location:</strong>
                    <span>{court.location}</span>
                  </div>
                  <div className="court-detail">
                    <strong>👥 Capacity:</strong>
                    <span>{court.capacity} people</span>
                  </div>
                <div className="court-detail">
                  <strong>📅 Time Slots:</strong>
                  <span className="availability-count">
                    {court.timeSlots?.length || court.availabilitySlots?.length || 0} slots per day
                  </span>
                </div>
                </div>

                <div className="court-card-footer">
                  <button className="view-details-btn">
                    View Full Schedule →
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {renderDetailsModal()}
        </>
      )}
    </div>
  );
};

export default CourtsView;


