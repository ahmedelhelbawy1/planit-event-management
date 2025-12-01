import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './WorkshopManagement.css';

const WorkshopManagement = ({ onMessage }) => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, published, rejected, needs_edits
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [actionType, setActionType] = useState(null); // publish, reject, request-edits
  const [feedback, setFeedback] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadWorkshops();
  }, []);

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getWorkshops(token);
      setWorkshops(response.data.workshops || []);
    } catch (error) {
      console.error('Error loading workshops:', error);
      onMessage('error', 'Failed to load workshops');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.publishWorkshop(selectedWorkshop._id, feedback, token);
      onMessage('success', 'Workshop published successfully!');
      await loadWorkshops();
      closeModal();
    } catch (error) {
      onMessage('error', error.message || 'Failed to publish workshop');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!feedback.trim()) {
      onMessage('error', 'Please provide rejection reason');
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.rejectWorkshop(selectedWorkshop._id, feedback, token);
      onMessage('success', 'Workshop rejected');
      await loadWorkshops();
      closeModal();
    } catch (error) {
      onMessage('error', error.message || 'Failed to reject workshop');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestEdits = async () => {
    if (!feedback.trim()) {
      onMessage('error', 'Please provide edit request details');
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.requestWorkshopEdits(selectedWorkshop._id, feedback, token);
      onMessage('success', 'Edit request sent to professor');
      await loadWorkshops();
      closeModal();
    } catch (error) {
      onMessage('error', error.message || 'Failed to request edits');
    } finally {
      setActionLoading(false);
    }
  };

  const openModal = (workshop, action) => {
    setSelectedWorkshop(workshop);
    setActionType(action);
    setFeedback('');
  };

  const closeModal = () => {
    setSelectedWorkshop(null);
    setActionType(null);
    setFeedback('');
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
        padding: '6px 16px',
        borderRadius: '16px',
        fontSize: '14px',
        fontWeight: '600'
      }}>
        {config.text}
      </span>
    );
  };

  const filteredWorkshops = workshops.filter(workshop => {
    if (filter === 'all') return true;
    return workshop.status === filter;
  });

  const getStatusCount = (status) => {
    if (status === 'all') return workshops.length;
    return workshops.filter(w => w.status === status).length;
  };

  if (loading) {
    return <div className="workshop-management-loading">Loading workshops...</div>;
  }

  return (
    <div className="workshop-management">
      <div className="workshop-management-header">
        <h2>Workshop Management</h2>
        <p>Review and manage workshop submissions from professors</p>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs">
        <button 
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({getStatusCount('all')})
        </button>
        <button 
          className={`filter-tab ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          Pending ({getStatusCount('pending')})
        </button>
        <button 
          className={`filter-tab ${filter === 'published' ? 'active' : ''}`}
          onClick={() => setFilter('published')}
        >
          Published ({getStatusCount('published')})
        </button>
        <button 
          className={`filter-tab ${filter === 'needs_edits' ? 'active' : ''}`}
          onClick={() => setFilter('needs_edits')}
        >
          Needs Edits ({getStatusCount('needs_edits')})
        </button>
        <button 
          className={`filter-tab ${filter === 'rejected' ? 'active' : ''}`}
          onClick={() => setFilter('rejected')}
        >
          Rejected ({getStatusCount('rejected')})
        </button>
      </div>

      {/* Workshops List */}
      <div className="workshops-list">
        {filteredWorkshops.length === 0 ? (
          <div className="no-workshops">
            <p>No workshops found for this filter</p>
          </div>
        ) : (
          filteredWorkshops.map((workshop) => (
            <div key={workshop._id} className="workshop-item">
              <div className="workshop-item-header">
                <div>
                  <h3>{workshop.name}</h3>
                  <p className="professor-name">By: Prof. {workshop.createdBy?.lastName || workshop.createdBy?.username}</p>
                </div>
                {getStatusBadge(workshop.status)}
              </div>

              <div className="workshop-item-details">
                <div className="detail-grid">
                  <div><strong>Location:</strong> {workshop.location}</div>
                  <div><strong>Faculty:</strong> {workshop.facultyResponsible}</div>
                  <div><strong>Start:</strong> {formatDateTime(workshop.startDateTime)}</div>
                  <div><strong>End:</strong> {formatDateTime(workshop.endDateTime)}</div>
                  <div><strong>Capacity:</strong> {workshop.capacity}</div>
                  <div><strong>Budget:</strong> {workshop.requiredBudget} EGP</div>
                </div>
                
                <div className="description">
                  <strong>Description:</strong>
                  <p>{workshop.shortDescription}</p>
                </div>

                {workshop.eventsOfficeFeedback && (
                  <div className="previous-feedback">
                    <strong>Previous Feedback:</strong>
                    <p>{workshop.eventsOfficeFeedback}</p>
                  </div>
                )}
              </div>

              {workshop.status !== 'rejected' && (
                <div className="workshop-actions">
                  {workshop.status !== 'published' && (
                    <button 
                      className="action-btn publish"
                      onClick={() => openModal(workshop, 'publish')}
                    >
                      ✓ Publish
                    </button>
                  )}
                  {workshop.status === 'pending' && (
                    <>
                      <button 
                        className="action-btn request-edits"
                        onClick={() => openModal(workshop, 'request-edits')}
                      >
                        ✎ Request Edits
                      </button>
                      <button 
                        className="action-btn reject"
                        onClick={() => openModal(workshop, 'reject')}
                      >
                        ✕ Reject
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Action Modal */}
      {selectedWorkshop && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>
              {actionType === 'publish' && 'Publish Workshop'}
              {actionType === 'reject' && 'Reject Workshop'}
              {actionType === 'request-edits' && 'Request Edits'}
            </h3>
            
            <div className="modal-workshop-info">
              <strong>{selectedWorkshop.name}</strong>
              <p>By: Prof. {selectedWorkshop.createdBy?.lastName || selectedWorkshop.createdBy?.username}</p>
            </div>

            <div className="modal-form">
              <label>
                {actionType === 'publish' && 'Feedback (Optional):'}
                {actionType === 'reject' && 'Rejection Reason (Required):'}
                {actionType === 'request-edits' && 'Edit Request Details (Required):'}
              </label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder={
                  actionType === 'publish' ? 'Congratulations message...' :
                  actionType === 'reject' ? 'Explain why this workshop is rejected...' :
                  'List the changes needed...'
                }
                rows={5}
                required={actionType !== 'publish'}
              />
            </div>

            <div className="modal-actions">
              <button 
                className="modal-btn cancel"
                onClick={closeModal}
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button 
                className={`modal-btn confirm ${actionType}`}
                onClick={() => {
                  if (actionType === 'publish') handlePublish();
                  else if (actionType === 'reject') handleReject();
                  else if (actionType === 'request-edits') handleRequestEdits();
                }}
                disabled={actionLoading}
              >
                {actionLoading ? 'Processing...' : 
                  actionType === 'publish' ? 'Publish Workshop' :
                  actionType === 'reject' ? 'Reject Workshop' :
                  'Request Edits'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkshopManagement;


