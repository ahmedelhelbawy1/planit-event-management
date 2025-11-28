import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import EditGymSessionModal from './EditGymSessionModal';
import './GymSessionManagement.css';

const GymSessionManagement = () => {
  const [sessions, setSessions] = useState([]);
  const [filteredSessions, setFilteredSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editingSession, setEditingSession] = useState(null);
  const [filter, setFilter] = useState('all'); // all, upcoming, past, cancelled

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    filterSessions();
  }, [sessions, filter]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getGymSessions(token);
      setSessions(response.data.gymSessions || []);
    } catch (error) {
      showMessage('error', error.message || 'Failed to load gym sessions');
    } finally {
      setLoading(false);
    }
  };

  const filterSessions = () => {
    const now = new Date();
    let filtered = sessions;

    if (filter === 'upcoming') {
      filtered = sessions.filter(session => {
        const sessionDate = new Date(session.date);
        const [hours, minutes] = session.time.split(':');
        sessionDate.setHours(parseInt(hours), parseInt(minutes));
        return sessionDate >= now && (session.status === 'active' || session.status === 'scheduled');
      });
    } else if (filter === 'past') {
      filtered = sessions.filter(session => {
        const sessionDate = new Date(session.date);
        const [hours, minutes] = session.time.split(':');
        sessionDate.setHours(parseInt(hours), parseInt(minutes));
        return sessionDate < now && (session.status === 'active' || session.status === 'scheduled');
      });
    } else if (filter === 'cancelled') {
      filtered = sessions.filter(session => session.status === 'cancelled');
    }

    setFilteredSessions(filtered);
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleEdit = (session) => {
    setEditingSession(session);
  };

  const handleEditSuccess = () => {
    setEditingSession(null);
    loadSessions();
    showMessage('success', 'Gym session updated successfully');
  };

  const handleCancel = async (sessionId) => {
    if (!window.confirm('Are you sure you want to cancel this gym session? Registered users will need to be notified.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.deleteGymSession(sessionId, token);
      showMessage('success', 'Gym session cancelled successfully');
      await loadSessions();
    } catch (error) {
      showMessage('error', error.message || 'Failed to cancel gym session');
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

  const formatDateTime = (dateString, time) => {
    const date = new Date(dateString);
    const [hours, minutes] = time.split(':');
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canEdit = (session) => {
    if (session.status === 'cancelled') return false;
    
    const sessionDate = new Date(session.date);
    const [hours, minutes] = session.time.split(':');
    sessionDate.setHours(parseInt(hours), parseInt(minutes));
    
    return sessionDate > new Date();
  };

  const getStatusDisplay = (status) => {
    if (status === 'scheduled') return 'active'; // Display 'scheduled' as 'active'
    return status;
  };

  if (loading) {
    return <div className="loading">Loading gym sessions...</div>;
  }

  return (
    <div className="gym-session-management">
      <div className="management-header">
        <h2>Gym Session Management</h2>
        <p>View, edit, and manage gym sessions</p>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Filter Buttons */}
      <div className="filter-tabs">
        <button
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Sessions ({sessions.length})
        </button>
        <button
          className={`filter-tab ${filter === 'upcoming' ? 'active' : ''}`}
          onClick={() => setFilter('upcoming')}
        >
          Upcoming
        </button>
        <button
          className={`filter-tab ${filter === 'past' ? 'active' : ''}`}
          onClick={() => setFilter('past')}
        >
          Past
        </button>
        <button
          className={`filter-tab ${filter === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled
        </button>
      </div>

      {/* Sessions Table */}
      {filteredSessions.length === 0 ? (
        <div className="no-sessions">
          <p>No gym sessions found for this filter.</p>
        </div>
      ) : (
        <div className="sessions-table-container">
          <table className="sessions-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Duration</th>
                <th>Participants</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.map((session) => (
                <tr key={session._id}>
                  <td>
                    <div className="date-time">
                      <div className="date">{formatDate(session.date)}</div>
                      <div className="time">{session.time}</div>
                    </div>
                  </td>
                  <td>
                    <span className="session-type-badge">{session.type}</span>
                  </td>
                  <td>{session.duration} min</td>
                  <td>
                    <span className="participants-count">
                      {session.registeredUsers?.length || 0} / {session.maxParticipants}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${getStatusDisplay(session.status)}`}>
                      {getStatusDisplay(session.status)}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {canEdit(session) && (
                        <>
                          <button
                            className="btn-edit"
                            onClick={() => handleEdit(session)}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            className="btn-cancel"
                            onClick={() => handleCancel(session._id)}
                          >
                            ❌ Cancel
                          </button>
                        </>
                      )}
                      {!canEdit(session) && session.status !== 'cancelled' && (
                        <span className="text-muted">Past session</span>
                      )}
                      {session.status === 'cancelled' && (
                        <span className="text-muted">Cancelled</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingSession && (
        <EditGymSessionModal
          session={editingSession}
          onClose={() => setEditingSession(null)}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
};

export default GymSessionManagement;

