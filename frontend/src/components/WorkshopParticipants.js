import React, { useState, useEffect } from 'react';
import { workshopAPI } from '../services/api';
import './WorkshopParticipants.css';

const WorkshopParticipants = ({ workshopId, workshopName, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadParticipants();
  }, [workshopId]);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await workshopAPI.getParticipants(workshopId, token);
      setData(response.data);
    } catch (error) {
      setError(error.message || 'Failed to load participants');
      console.error('Error loading participants:', error);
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="workshop-participants-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Workshop Participants</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading participants...</p>
          </div>
        ) : error ? (
          <div className="error-state">
            <p className="error-message">{error}</p>
            <button onClick={loadParticipants} className="retry-btn">Retry</button>
          </div>
        ) : (
          <>
            <div className="workshop-summary">
              <h3>{data.workshop.name}</h3>
              <div className="summary-grid">
                <div className="summary-item">
                  <span className="summary-label">Location:</span>
                  <span className="summary-value">{data.workshop.location}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Start:</span>
                  <span className="summary-value">{formatDateTime(data.workshop.startDateTime)}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">End:</span>
                  <span className="summary-value">{formatDateTime(data.workshop.endDateTime)}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Capacity:</span>
                  <span className="summary-value">{data.workshop.capacity}</span>
                </div>
                <div className="summary-item highlight">
                  <span className="summary-label">Registered:</span>
                  <span className="summary-value">{data.workshop.totalRegistered}</span>
                </div>
                <div className="summary-item highlight">
                  <span className="summary-label">Remaining Spots:</span>
                  <span className="summary-value remaining">
                    {data.workshop.remainingSpots > 0 ? data.workshop.remainingSpots : 'Full'}
                  </span>
                </div>
              </div>
            </div>

            <div className="participants-section">
              <h4>Participants List ({data.participants.length})</h4>
              {data.participants.length === 0 ? (
                <div className="no-participants">
                  <p>No participants registered yet.</p>
                </div>
              ) : (
                <div className="participants-table-wrapper">
                  <table className="participants-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>ID</th>
                        <th>Payment</th>
                        <th>Amount</th>
                        <th>Registered At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.participants.map((participant, index) => (
                        <tr key={participant._id}>
                          <td>{index + 1}</td>
                          <td>{participant.name}</td>
                          <td>{participant.email}</td>
                          <td>{participant.studentStaffId}</td>
                          <td>
                            <span className={`payment-badge ${participant.paymentMethod}`}>
                              {participant.paymentMethod === 'free' ? 'Free' : 
                               participant.paymentMethod === 'stripe' ? 'Card' : 
                               'Wallet'}
                            </span>
                          </td>
                          <td>
                            {participant.amountPaid > 0 ? `${participant.amountPaid} EGP` : '-'}
                          </td>
                          <td>{formatDateTime(participant.registeredAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={onClose} className="close-modal-btn">Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default WorkshopParticipants;



