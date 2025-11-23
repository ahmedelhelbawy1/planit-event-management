import React, { useState } from 'react';
import './WorkshopDetailsModal.css';
import RatingSection from './ratings/RatingSection';

const WorkshopDetailsModal = ({ workshop, isOpen, onClose }) => {
  console.log('WorkshopDetailsModal - isOpen:', isOpen, 'workshop:', workshop);
  if (!isOpen || !workshop) return null;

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
    const startDate = new Date(workshop.startDateTime);
    const endDate = new Date(workshop.endDateTime);
    const regDeadline = new Date(workshop.registrationDeadline);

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
      <div className="workshop-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-content">
            <h2>{workshop.name}</h2>
            <span className="status-badge" style={{ backgroundColor: status.color }}>
              {status.text}
            </span>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {/* Workshop Information */}
          <div className="info-section">
            <h3>Workshop Information</h3>
            <div className="info-grid">
              <div className="info-item">
                <strong>Location:</strong>
                <span>{workshop.location}</span>
              </div>
              <div className="info-item">
                <strong>Start Date & Time:</strong>
                <span>{formatDateTime(workshop.startDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>End Date & Time:</strong>
                <span>{formatDateTime(workshop.endDateTime)}</span>
              </div>
              <div className="info-item">
                <strong>Registration Deadline:</strong>
                <span>{formatDateTime(workshop.registrationDeadline)}</span>
              </div>
              <div className="info-item">
                <strong>Faculty Responsible:</strong>
                <span>{workshop.facultyResponsible}</span>
              </div>
              <div className="info-item">
                <strong>Capacity:</strong>
                <span>{workshop.capacity} participants</span>
              </div>
            </div>
            <div className="description">
              <strong>Short Description:</strong>
              <p>{workshop.shortDescription}</p>
            </div>
            <div className="agenda">
              <strong>Full Agenda:</strong>
              <p>{workshop.fullAgenda}</p>
            </div>
          </div>

          {/* Participants Section */}
          {workshop.registrations && workshop.registrations.length > 0 && (
            <div className="participants-section">
              <h3>Registered Participants ({workshop.registrations.length})</h3>
              <div className="participants-grid">
                {workshop.registrations.map((registration, index) => (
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
          <RatingSection eventType="Workshop" eventId={workshop._id} />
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

export default WorkshopDetailsModal;
