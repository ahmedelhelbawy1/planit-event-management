import React, { useState, useEffect } from 'react';
import { eventAPI, professorAPI } from '../services/api';
import CreateWorkshopForm from './CreateWorkshopForm';
import EditWorkshopModal from './EditWorkshopModal';
import CertificateManagement from './CertificateManagement';
import './ProfessorDashboard.css';

const ProfessorDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState(user.userType === 'TeacherAssistant' ? 'certificates' : 'my-workshops');
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editingWorkshop, setEditingWorkshop] = useState(null);

  useEffect(() => {
    loadWorkshops();
  }, []);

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
              {getStatusBadge(workshop.status)}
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
                <strong>Budget:</strong> {workshop.requiredBudget} EGP ({workshop.fundingSource})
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
        <h1>Welcome, {user.userType === 'TeacherAssistant' ? 'TA' : 'Professor'} {user.lastName || user.username}!</h1>
        <p>{user.userType === 'TeacherAssistant' ? 'Manage workshop certificates' : 'Create and manage your workshops'}</p>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="dashboard-tabs">
        {user.userType === 'Professor' && (
          <>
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
          </>
        )}
        <button 
          className={`tab-button ${activeTab === 'certificates' ? 'active' : ''}`}
          onClick={() => setActiveTab('certificates')}
        >
          Certificates
        </button>
      </div>

      {/* Tab Content */}
      <div className="dashboard-content">
        {user.userType === 'Professor' && activeTab === 'my-workshops' && renderMyWorkshops()}
        {user.userType === 'Professor' && activeTab === 'create-workshop' && (
          <CreateWorkshopForm onSuccess={handleWorkshopCreated} />
        )}
        {activeTab === 'certificates' && <CertificateManagement />}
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
    </div>
  );
};

export default ProfessorDashboard;

