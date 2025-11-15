import React, { useState, useEffect } from 'react';
import { courtAPI } from '../services/api';
import './CourtsView.css';

const CourtsView = () => {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    loadCourts();
  }, [selectedType, selectedDate]);

  const loadCourts = async () => {
    try {
      setLoading(true);
      const type = selectedType === 'all' ? null : selectedType;
      const date = selectedDate || null;
      const response = await courtAPI.getCourts(type, date);
      setCourts(response.data.courts);
    } catch (error) {
      console.error('Error loading courts:', error);
      setCourts([]);
    } finally {
      setLoading(false);
    }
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
    return court.availabilitySlots?.filter(slot => slot.isAvailable) || [];
  };

  const getUnavailableSlots = (court) => {
    return court.availabilitySlots?.filter(slot => !slot.isAvailable) || [];
  };

  const handleCourtClick = (court) => {
    setSelectedCourt(court);
    setShowDetailsModal(true);
  };

  const renderDetailsModal = () => {
    if (!showDetailsModal || !selectedCourt) return null;

    const availableSlots = getAvailableSlots(selectedCourt);
    const unavailableSlots = getUnavailableSlots(selectedCourt);

    // Group slots by date
    const slotsByDate = {};
    selectedCourt.availabilitySlots?.forEach(slot => {
      const dateKey = new Date(slot.date).toDateString();
      if (!slotsByDate[dateKey]) {
        slotsByDate[dateKey] = { available: [], unavailable: [] };
      }
      if (slot.isAvailable) {
        slotsByDate[dateKey].available.push(slot);
      } else {
        slotsByDate[dateKey].unavailable.push(slot);
      }
    });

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
                        {dateSlots.available.map((slot, slotIndex) => (
                          <div key={slotIndex} className="time-slot available-slot">
                            <span className="slot-time">
                              {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                            </span>
                            <span className="slot-status">✓ Available</span>
                          </div>
                        ))}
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

  return (
    <div className="courts-view">
      <div className="courts-header">
        <h2>Campus Sports Courts</h2>
        <p>Browse available sports facilities and their schedules</p>
      </div>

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
                    <strong>📅 Available Slots:</strong>
                    <span className="availability-count">
                      {availableSlots.length} of {totalSlots}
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
    </div>
  );
};

export default CourtsView;


