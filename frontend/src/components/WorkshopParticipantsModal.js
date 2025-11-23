import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './WorkshopParticipantsModal.css';

const WorkshopParticipantsModal = ({ workshop, isOpen, onClose }) => {
  const [participants, setParticipants] = useState([]);
  const [workshopDetails, setWorkshopDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && workshop) {
      loadParticipants();
    }
  }, [isOpen, workshop]);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('token');
      console.log('Loading participants for workshop:', workshop._id);
      console.log('Token exists:', !!token);
      
      const response = await eventAPI.getWorkshopParticipants(workshop._id, token);
      console.log('API response:', response);

      setWorkshopDetails(response.data.workshop);
      setParticipants(response.data.participants);
    } catch (err) {
      console.error('Full error object:', err);
      console.error('Error response:', err.response);
      setError(err.message || 'Failed to load participants');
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

  const getCapacityStatus = (remaining, total) => {
    const percentage = ((total - remaining) / total) * 100;
    
    if (remaining === 0) {
      return { status: 'full', color: '#dc3545', text: 'Full' };
    } else if (percentage >= 80) {
      return { status: 'almost-full', color: '#ffc107', text: 'Almost Full' };
    } else {
      return { status: 'available', color: '#28a745', text: 'Available' };
    }
  };

  const getUserTypeIcon = (userType) => {
    switch (userType) {
      case 'Student':
        return '🎓';
      case 'Staff':
        return '👔';
      case 'TeacherAssistant':
        return '👨‍🏫';
      default:
        return '👤';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="participants-modal-overlay">
      <div className="participants-modal">
        <div className="modal-header">
          <h2>Workshop Participants</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading participants...</p>
          </div>
        )}

        {error && (
          <div className="error-state">
            <p>❌ {error}</p>
            <button onClick={loadParticipants} className="retry-button">Retry</button>
          </div>
        )}

        {!loading && !error && workshopDetails && (
          <>
            <div className="workshop-summary">
              <h3>{workshopDetails.name}</h3>
              
              <div className="capacity-info">
                <div className="capacity-bar">
                  <div 
                    className="capacity-fill"
                    style={{
                      width: `${((workshopDetails.capacity - workshopDetails.remainingSpots) / workshopDetails.capacity) * 100}%`,
                      backgroundColor: getCapacityStatus(workshopDetails.remainingSpots, workshopDetails.capacity).color
                    }}
                  ></div>
                </div>
                <div className="capacity-stats">
                  <span className="registered">
                    {workshopDetails.registeredCount} Registered
                  </span>
                  <span className="remaining">
                    {workshopDetails.remainingSpots} Spots Left
                  </span>
                  <span className="total">
                    Total: {workshopDetails.capacity}
                  </span>
                </div>
                <div className="capacity-status">
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getCapacityStatus(workshopDetails.remainingSpots, workshopDetails.capacity).color }}
                  >
                    {getCapacityStatus(workshopDetails.remainingSpots, workshopDetails.capacity).text}
                  </span>
                </div>
              </div>

              <div className="workshop-details">
                <div className="detail-item">
                  <strong>Registration Deadline:</strong>
                  <span>{formatDateTime(workshopDetails.registrationDeadline)}</span>
                </div>
                <div className="detail-item">
                  <strong>Workshop Date:</strong>
                  <span>{formatDateTime(workshopDetails.startDateTime)}</span>
                </div>
                <div className="detail-item">
                  <strong>Status:</strong>
                  <span className={`status-badge ${workshopDetails.status}`}>
                    {workshopDetails.status.charAt(0).toUpperCase() + workshopDetails.status.slice(1)}
                  </span>
                </div>
              </div>
            </div>

            <div className="participants-list">
              <h4>Registered Participants ({participants.length})</h4>
              
              {participants.length === 0 ? (
                <div className="no-participants">
                  <p>No participants have registered yet.</p>
                </div>
              ) : (
                <div className="participants-grid">
                  {participants.map((participant, index) => (
                    <div key={participant.registrationId || index} className="participant-card">
                      <div className="participant-header">
                        <div className="participant-info">
                          <span className="user-type-icon">
                            {participant.user ? getUserTypeIcon(participant.user.userType) : getUserTypeIcon('Unknown')}
                          </span>
                          <div className="participant-name">
                            <strong>
                              {participant.user 
                                ? `${participant.user.firstName} ${participant.user.lastName}`
                                : participant.name
                              }
                            </strong>
                            {participant.user && (
                              <span className="user-type">
                                {participant.user.userType.replace(/([A-Z])/g, ' $1').trim()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="registration-date">
                          Registered: {formatDateTime(participant.registeredAt)}
                        </div>
                      </div>
                      
                      <div className="participant-details">
                        <div className="detail-row">
                          <strong>Email:</strong>
                          <span>{participant.user ? participant.user.email : participant.email}</span>
                        </div>
                        <div className="detail-row">
                          <strong>ID:</strong>
                          <span>{participant.user?.profile?.gucId || participant.studentStaffId || 'N/A'}</span>
                        </div>
                        {participant.user?.profile?.department && (
                          <div className="detail-row">
                            <strong>Department:</strong>
                            <span>{participant.user.profile.department}</span>
                          </div>
                        )}
                        {participant.user?.profile?.level && (
                          <div className="detail-row">
                            <strong>Level:</strong>
                            <span>{participant.user.profile.level}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div className="modal-footer">
          <button className="close-footer-button" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default WorkshopParticipantsModal;
