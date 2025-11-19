import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventAPI, professorAPI } from '../services/api';
import CreateWorkshopForm from './CreateWorkshopForm';
import EditWorkshopModal from './EditWorkshopModal';
import WorkshopParticipantsModal from './WorkshopParticipantsModal';
import './ProfessorDashboard.css';

const ProfessorDashboard = ({ user }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('my-workshops');
  const [workshops, setWorkshops] = useState([]);
  const [favoritesSet, setFavoritesSet] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editingWorkshop, setEditingWorkshop] = useState(null);
  const [participantsWorkshop, setParticipantsWorkshop] = useState(null);

  useEffect(() => {
    loadWorkshops();
    loadFavoritesIfNeeded();
  }, []);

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
      // ignore
    }
  };

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getWorkshops(token);
      setWorkshops(response.data.workshops || []);
      setError('');
    } catch (err) {
      setError('Failed to load workshops');
      console.error('Error loading workshops:', err);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleWorkshopCreated = async () => {
    showMessage('success', 'Workshop created and submitted for review!');
    await loadWorkshops();
    setActiveTab('my-workshops');
  };

  const handleWorkshopUpdated = async () => {
    showMessage('success', 'Workshop updated successfully!');
    setEditingWorkshop(null);
    await loadWorkshops();
  };

  const handleDeleteWorkshop = async (workshopId, workshopName) => {
    if (!window.confirm(`Are you sure you want to delete "${workshopName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.deleteWorkshop(workshopId, token);
      showMessage('success', 'Workshop deleted successfully!');
      await loadWorkshops();
    } catch (error) {
      showMessage('error', error.message || 'Failed to delete workshop');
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

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { text: 'Pending Review', color: '#f39c12', bgColor: '#fef5e7' },
      published: { text: 'Published', color: '#27ae60', bgColor: '#eafaf1' },
      rejected: { text: 'Rejected', color: '#e74c3c', bgColor: '#fadbd8' },
      needs_edits: { text: 'Needs Edits', color: '#3498db', bgColor: '#ebf5fb' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span style={{
        backgroundColor: config.bgColor,
        color: config.color,
        padding: '4px 12px',
        borderRadius: '12px',
        fontSize: '14px',
        fontWeight: '600'
      }}>
        {config.text}
      </span>
    );
  };

  const renderMyWorkshops = () => {
    if (loading) {
      return <div className="loading">Loading workshops...</div>;
    }

    if (workshops.length === 0) {
      return (
        <div className="no-workshops">
          <h3>No Workshops Yet</h3>
          <p>You haven't created any workshops yet. Click "Create Workshop" to get started!</p>
          <button 
            className="create-button"
            onClick={() => setActiveTab('create-workshop')}
          >
            Create Your First Workshop
          </button>
        </div>
      );
    }

    return (
      <div className="workshops-list">
        {workshops.map((workshop) => (
          <div key={workshop._id} className="workshop-card">
            <div className="workshop-header">
              <h3>{workshop.name}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* View Participants button for professors */}
                {(() => {
                  const rawUser = localStorage.getItem('user');
                  const user = rawUser ? JSON.parse(rawUser) : null;
                  if (user && user.userType === 'Professor') {
                    return (
                      <button 
                        className="participants-button"
                        onClick={() => setParticipantsWorkshop(workshop)}
                        style={{
                          backgroundColor: '#007bff',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          fontSize: '16px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease',
                          marginRight: '4px'
                        }}
                        onMouseOver={(e) => e.target.style.backgroundColor = '#0056b3'}
                        onMouseOut={(e) => e.target.style.backgroundColor = '#007bff'}
                        title="View workshop participants"
                      >
                        View Participants ({workshop.registrations?.length || 0})
                      </button>
                    );
                  }
                  return null;
                })()}
                
                {/* Favorite heart for professors/students/etc. */}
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
                        onClick={async () => {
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
                            showMessage('error', err.message || 'Failed to update favorite');
                          }
                        }}
                        title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                        aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        {isFav ? '♥' : '♡'}
                      </button>
                    );
                  } catch (err) {
                    return null;
                  }
                })()}
                
                {getStatusBadge(workshop.status)}
              </div>
            </div>
            
            <div className="workshop-details">
              <div className="detail-row">
                <strong>Location:</strong> {workshop.location}
              </div>
              <div className="detail-row">
                <strong>Faculty:</strong> {workshop.facultyResponsible}
              </div>
              <div className="detail-row">
                <strong>Start:</strong> {formatDateTime(workshop.startDateTime)}
              </div>
              <div className="detail-row">
                <strong>End:</strong> {formatDateTime(workshop.endDateTime)}
              </div>
              <div className="detail-row">
                <strong>Capacity:</strong> {workshop.capacity} participants
              </div>
              <div className="detail-row">
                <strong>Registration Deadline:</strong> {formatDateTime(workshop.registrationDeadline)}
              </div>
              
              {workshop.eventsOfficeFeedback && (
                <div className="feedback-section">
                  <strong>Events Office Feedback:</strong>
                  <p>{workshop.eventsOfficeFeedback}</p>
                </div>
              )}
              
              {workshop.reviewedBy && (
                <div className="detail-row">
                  <strong>Reviewed by:</strong> {workshop.reviewedBy.username} on {formatDateTime(workshop.reviewedAt)}
                </div>
              )}
            </div>

            {(workshop.status === 'pending' || workshop.status === 'needs_edits' || workshop.status === 'rejected') && (
              <div className="workshop-actions">
                {(workshop.status === 'pending' || workshop.status === 'needs_edits') && (
                  <button 
                    className="edit-button"
                    onClick={() => setEditingWorkshop(workshop)}
                  >
                    Edit Workshop
                  </button>
                )}
                <button 
                  className="delete-button"
                  onClick={() => handleDeleteWorkshop(workshop._id, workshop.name)}
                >
                  Delete Workshop
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="professor-dashboard">
      <div className="dashboard-header">
        <h1>Welcome, Professor {user.lastName || user.username}!</h1>
        <p>Create and manage your workshops</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="dashboard-tabs">
        <button 
          className={`tab-button ${activeTab === 'my-workshops' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-workshops')}
        >
          My Workshops ({workshops.length})
        </button>
        <button 
          className={`tab-button ${activeTab === 'create-workshop' ? 'active' : ''}`}
          onClick={() => setActiveTab('create-workshop')}
        >
          Create Workshop
        </button>
        <button
          className="tab-button"
          onClick={() => navigate('/certificates')}
        >
          Certificates
        </button>
      </div>

      {/* Tab Content */}
      <div className="dashboard-content">
        {activeTab === 'my-workshops' && renderMyWorkshops()}
        {activeTab === 'create-workshop' && (
          <CreateWorkshopForm onSuccess={handleWorkshopCreated} />
        )}
      </div>

      {/* Edit Workshop Modal */}
      {editingWorkshop && (
        <EditWorkshopModal
          workshop={editingWorkshop}
          isOpen={!!editingWorkshop}
          onClose={() => setEditingWorkshop(null)}
          onSuccess={handleWorkshopUpdated}
        />
      )}

      {/* Workshop Participants Modal */}
      {participantsWorkshop && (
        <WorkshopParticipantsModal
          workshop={participantsWorkshop}
          isOpen={!!participantsWorkshop}
          onClose={() => setParticipantsWorkshop(null)}
        />
      )}
    </div>
  );
};

export default ProfessorDashboard;

