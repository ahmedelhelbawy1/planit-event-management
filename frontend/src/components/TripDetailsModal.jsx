import React, { useState } from 'react';
import './TripDetailsModal.css';
import RatingSection from './ratings/RatingSection';

const TripDetailsModal = ({ trip, isOpen, onClose }) => {
  if (!isOpen || !trip) return null;

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventStatus = () => {
    const now = new Date();
    const startDate = new Date(trip.startDateTime);
    const endDate = new Date(trip.endDateTime);
    const regDeadline = new Date(trip.registrationDeadline);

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

  const status = getEventStatus();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="trip-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-content">
            <h2>{trip.name}</h2>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Trip Information */}
          <div className="info-section">
            <h3>Trip Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <strong>Location:</strong>
                <span>{trip.location}</span>
              </div>
              <div className="info-item">
                <strong>Start Date & Time:</strong>
                <span>{formatDateTime(trip.startDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>End Date & Time:</strong>
                <span>{formatDateTime(trip.endDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>Registration Deadline:</strong>
                <span>{formatDateTime(trip.registrationDeadline)}</span>
              </div>
              <div className="info-item">
                <strong>Price:</strong>
                <span>${trip.price}</span>
              </div>
              <div className="info-item">
                <strong>Capacity:</strong>
                <span>{trip.capacity} participants</span>
              </div>
            </div>
            <div className="description">
              <strong>Description:</strong>
              <p>{trip.shortDescription}</p>
            </div>
          </div>

          {/* Participants Section */}
          {trip.registrations && trip.registrations.length > 0 && (
            <div className="participants-section">
              <h3>Registered Participants ({trip.registrations.length})</h3>
              <div className="participants-grid">
                {trip.registrations.map((registration, index) => (
                  <div key={index} className="participant-card">
                    <h4>{registration.name}</h4>
                    <p>{registration.email}</p>
                    <p>ID: {registration.studentStaffId}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ratings and Reviews Section */}
          <RatingSection eventType="Trip" eventId={trip._id} />
        </div>

        <div className="modal-footer">
          <button className="close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TripDetailsModal;
