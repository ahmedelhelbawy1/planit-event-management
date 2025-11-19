import React, { useState, useEffect } from 'react';
import { vendorPollAPI, eventAPI } from '../services/api';
import './VendorPollManagement.css';

const VendorPollManagement = () => {
  const [polls, setPolls] = useState([]);
  const [pendingApplications, setPendingApplications] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [pollResults, setPollResults] = useState(null);
  const [showVotingModal, setShowVotingModal] = useState(false);
  const [votingPoll, setVotingPoll] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    conflictingApplicationIds: [],
    endsAt: ''
  });

  useEffect(() => {
    loadPolls();
    loadPendingApplications();
  }, []);

  const loadPolls = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const userType = localStorage.getItem('userType');
      
      let response;
      if (userType === 'EventsOffice') {
        response = await vendorPollAPI.getAllPolls(token);
      } else {
        response = await vendorPollAPI.getActivePolls(token);
      }
      
      setPolls(response.data.polls);
    } catch (error) {
      console.error('Error loading polls:', error);
      setError('Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const loadPendingApplications = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await eventAPI.getAllPlatformBoothApplications(token);
      const pending = response.data.applications.filter(app => app.status === 'pending');
      setPendingApplications(pending);
    } catch (error) {
      console.error('Error loading pending applications:', error);
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    
    console.log('Creating poll with data:', formData);
    const userType = localStorage.getItem('userType');
    console.log('Current user type:', userType);
    
    if (formData.conflictingApplicationIds.length < 2) {
      setError('Please select at least 2 conflicting applications');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      console.log('Sending poll data to API:', formData);
      await vendorPollAPI.createVendorPoll(formData, token);
      
      setSuccessMessage('Poll created successfully!');
      setShowCreateForm(false);
      setFormData({
        title: '',
        description: '',
        conflictingApplicationIds: [],
        endsAt: ''
      });
      await loadPolls();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('Error creating poll:', error);
      setError(error.message || 'Failed to create poll');
    }
  };

  const handleViewResults = async (pollId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorPollAPI.getPollResults(pollId, token);
      setSelectedPoll(response.data.poll);
      setPollResults(response.data.results);
    } catch (error) {
      setError('Failed to load poll results');
      console.error('Error loading poll results:', error);
    }
  };

  const handleClosePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to close this poll? This will automatically accept the winning application and reject the others.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await vendorPollAPI.closePoll(pollId, token);
      
      setSuccessMessage('Poll closed successfully!');
      await loadPolls();
      setSelectedPoll(null);
      setPollResults(null);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to close poll');
    }
  };

  const handleVote = async (pollId) => {
    console.log('handleVote called with pollId:', pollId);
    console.log('selectedVendor:', selectedVendor);
    
    if (!selectedVendor) {
      setError('Please select a vendor before voting');
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      console.log('Submitting vote for pollId:', pollId, 'selectedVendor:', selectedVendor);
      await vendorPollAPI.voteInPoll(pollId, selectedVendor, token);
      
      setSuccessMessage('Your vote has been submitted successfully!');
      setShowVotingModal(false);
      setSelectedVendor('');
      await loadPolls();
    } catch (error) {
      console.error('Voting error:', error);
      setError(error.response?.data?.message || 'Failed to submit vote');
    }
  };

  const openVotingModal = (poll) => {
    console.log('Opening voting modal with poll:', poll);
    setVotingPoll(poll);
    setSelectedVendor('');
    setShowVotingModal(true);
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getPollStatus = (poll) => {
    if (poll.status === 'closed') return 'Closed';
    if (new Date() > new Date(poll.endsAt)) return 'Ended';
    return 'Active';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Active': return '#27ae60';
      case 'Ended': return '#e74c3c';
      case 'Closed': return '#95a5a6';
      default: return '#7f8c8d';
    }
  };

  const findConflicts = () => {
    const conflicts = {};
    
    // Find applications with same booth location that have overlapping dates
    pendingApplications.forEach((app, index) => {
      pendingApplications.forEach((otherApp, otherIndex) => {
        if (index !== otherIndex && app.boothLocation === otherApp.boothLocation) {
          // Check for overlapping dates
          const appStart = new Date(app.startDate);
          const appEnd = new Date(app.endDate);
          const otherStart = new Date(otherApp.startDate);
          const otherEnd = new Date(otherApp.endDate);
          
          const datesOverlap = (
            appStart <= otherEnd && otherStart <= appEnd
          );
          
          if (datesOverlap && app.vendor?._id !== otherApp.vendor?._id) {
            const key = `${app.boothLocation}-${appStart.toISOString()}-${appEnd.toISOString()}`;
            if (!conflicts[key]) {
              conflicts[key] = [];
            }
            
            // Add both applications if not already added
            if (!conflicts[key].find(a => a._id === app._id)) {
              conflicts[key].push(app);
            }
            if (!conflicts[key].find(a => a._id === otherApp._id)) {
              conflicts[key].push(otherApp);
            }
          }
        }
      });
    });

    return Object.values(conflicts).filter(group => group.length > 1);
  };

  const conflictGroups = findConflicts();

  if (loading) {
    return (
      <div className="vendor-poll-management">
        <h2>Vendor Poll Management</h2>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="vendor-poll-management">
      <div className="header">
        <h2>Vendor Poll Management</h2>
        <button 
          className="create-poll-button"
          onClick={() => setShowCreateForm(true)}
        >
          Create New Poll
        </button>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      {successMessage && (
        <div className="success">{successMessage}</div>
      )}

      {/* Create Poll Form */}
      {showCreateForm && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Create Vendor Poll</h3>
            <form onSubmit={handleCreatePoll}>
              <div className="form-group">
                <label>Poll Title:</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                  placeholder="e.g., Main Hall Booth Selection"
                />
              </div>

              {/* Voting Section */}
              <div className="voting-section">
                <h4>
                  <span className="voting-icon">🗳️</span>
                  Voting Options - Select Conflicting Vendors
                </h4>
                <p className="voting-description">
                  Choose the vendors that users will vote for. These should be the conflicting booth applications.
                </p>
                
                {conflictGroups.length === 0 ? (
                  <div className="no-voting-options">
                    <span className="warning-icon">⚠️</span>
                    <p>No conflicting applications found for voting.</p>
                    <p className="hint">Applications must have the same booth location and overlapping dates to appear here.</p>
                  </div>
                ) : (
                  <div className="voting-options-container">
                    {conflictGroups.map((group, groupIndex) => (
                      <div key={groupIndex} className="voting-conflict-group">
                        <div className="conflict-header">
                          <span className="location-badge">📍 {group[0].boothLocation}</span>
                          <span className="conflict-period">
                            {formatDate(group[0].startDate)} - {formatDate(group[0].endDate)}
                          </span>
                        </div>
                        
                        <div className="vendor-selection-area">
                          <div className="selection-instruction">
                            <strong>Select vendors for this poll:</strong>
                          </div>
                          
                          {group.map((app, appIndex) => (
                            <label key={app._id} className="vendor-select-option">
                              <input
                                type="checkbox"
                                checked={formData.conflictingApplicationIds.includes(app._id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData({
                                      ...formData,
                                      conflictingApplicationIds: [...formData.conflictingApplicationIds, app._id]
                                    });
                                  } else {
                                    setFormData({
                                      ...formData,
                                      conflictingApplicationIds: formData.conflictingApplicationIds.filter(id => id !== app._id)
                                    });
                                  }
                                }}
                              />
                              <div className="vendor-card">
                                <div className="vendor-info">
                                  <div className="vendor-name">
                                    <strong>{app.vendor?.companyName || 'Unknown Vendor'}</strong>
                                    {app.vendor?.firstName && app.vendor?.lastName && (
                                      <span className="contact-name">({app.vendor.firstName} {app.vendor.lastName})</span>
                                    )}
                                  </div>
                                  <div className="vendor-details">
                                    <span className="booth-size">📐 {app.boothSize}</span>
                                    <span className="contact-email">📧 {app.vendor?.email}</span>
                                  </div>
                                </div>
                                <div className="selection-indicator">
                                  {formData.conflictingApplicationIds.includes(app._id) && (
                                    <span className="selected-badge">✓ Selected for Voting</span>
                                  )}
                                </div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    
                    {formData.conflictingApplicationIds.length > 0 && (
                      <div className="selected-summary">
                        <span className="selected-count">
                          {formData.conflictingApplicationIds.length} vendor{formData.conflictingApplicationIds.length > 1 ? 's' : ''} selected for voting
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Description:</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  required
                  rows={3}
                  placeholder="Explain the conflict and what users are voting for"
                />
              </div>

              <div className="form-group">
                <label>Conflicting Applications:</label>
                {conflictGroups.length === 0 ? (
                  <p className="no-conflicts">No conflicting applications found. Applications must have the same location and overlapping dates.</p>
                ) : (
                  <div className="conflict-groups">
                    {conflictGroups.map((group, index) => (
                      <div key={index} className="conflict-group">
                        <h4>Conflict Group {index + 1}: {group[0].boothLocation}</h4>
                        {group.map(app => (
                          <label key={app._id} className="application-checkbox">
                            <input
                              type="checkbox"
                              checked={formData.conflictingApplicationIds.includes(app._id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormData({
                                    ...formData,
                                    conflictingApplicationIds: [...formData.conflictingApplicationIds, app._id]
                                  });
                                } else {
                                  setFormData({
                                    ...formData,
                                    conflictingApplicationIds: formData.conflictingApplicationIds.filter(id => id !== app._id)
                                  });
                                }
                              }}
                            />
                            <span>
                              {app.vendor.firstName} {app.vendor.lastName} - 
                              {formatDateTime(app.startDate)} to {formatDateTime(app.endDate)}
                            </span>
                          </label>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Poll Ends At:</label>
                <input
                  type="datetime-local"
                  value={formData.endsAt}
                  onChange={(e) => setFormData({...formData, endsAt: e.target.value})}
                  required
                  min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)} // Minimum 1 hour from now
                />
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={conflictGroups.length === 0}>
                  Create Poll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Polls List */}
      <div className="polls-list">
        <h3>All Polls</h3>
        {polls.length === 0 ? (
          <p className="no-polls">No polls created yet</p>
        ) : (
          <table className="polls-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Created</th>
                <th>Ends</th>
                <th>Votes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {polls.map((poll) => (
                <tr key={poll._id}>
                  <td>{poll.title}</td>
                  <td>
                    <span 
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(getPollStatus(poll)) }}
                    >
                      {getPollStatus(poll)}
                    </span>
                  </td>
                  <td>{formatDateTime(poll.createdAt)}</td>
                  <td>{formatDateTime(poll.endsAt)}</td>
                  <td>{poll.votes?.length || 0}</td>
                  <td>
                    <button 
                      onClick={() => handleViewResults(poll._id)}
                      className="view-results-button"
                    >
                      View Results
                    </button>
                    {getPollStatus(poll) === 'Active' && (
                      <>
                        <button 
                          onClick={() => openVotingModal(poll)}
                          className="vote-button"
                        >
                          Vote
                        </button>
                        <button 
                          onClick={() => handleClosePoll(poll._id)}
                          className="close-poll-button"
                        >
                          Close Poll
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Poll Results Modal */}
      {selectedPoll && pollResults && (
        <div className="modal-overlay">
          <div className="modal results-modal">
            <h3>Poll Results: {selectedPoll.title}</h3>
            <div className="poll-summary">
              <p><strong>Status:</strong> {selectedPoll.status}</p>
              <p><strong>Total Votes:</strong> {selectedPoll.votes?.length || 0}</p>
              <p><strong>Created:</strong> {formatDateTime(selectedPoll.createdAt)}</p>
              <p><strong>Ended:</strong> {selectedPoll.processedAt ? formatDateTime(selectedPoll.processedAt) : 'Still active'}</p>
            </div>

            <div className="results-list">
              <h4>Voting Results:</h4>
              {pollResults.map((result, index) => (
                <div key={result.application._id} className="result-item">
                  <div className="result-header">
                    <h5>
                      {index === 0 && selectedPoll.status === 'closed' && '🏆 '}
                      {result.vendorName}
                    </h5>
                    <span className="vote-count">{result.votes} votes</span>
                  </div>
                  <div className="result-details">
                    <p><strong>Location:</strong> {result.application.boothLocation}</p>
                    <p><strong>Duration:</strong> {result.application.duration} week{result.application.duration > 1 ? 's' : ''}</p>
                  </div>
                  {result.voters.length > 0 && (
                    <div className="voters-list">
                      <strong>Voters:</strong>
                      <ul>
                        {result.voters.map((voter, idx) => (
                          <li key={idx}>
                            {voter.user.firstName} {voter.user.lastName} ({voter.user.userType}) - 
                            {formatDateTime(voter.votedAt)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button onClick={() => {setSelectedPoll(null); setPollResults(null);}}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voting Modal */}
      {showVotingModal && votingPoll && (
        <div className="modal-overlay">
          <div className="modal voting-modal">
            <h3>Cast Your Vote: {votingPoll.title}</h3>
            <div className="poll-info">
              <p><strong>Description:</strong> {votingPoll.description}</p>
              <p><strong>Ends:</strong> {formatDateTime(votingPoll.endsAt)}</p>
              <p><strong>Total Votes:</strong> {votingPoll.votes?.length || 0}</p>
            </div>

            <div className="voting-options">
              <h4>Choose a vendor:</h4>
              {votingPoll.conflictingApplications?.map((conflictItem) => {
                const app = conflictItem.application;
                return (
                  <label key={app._id} className="vendor-option">
                    <input
                      type="radio"
                      name="vendor-selection"
                      value={app._id}
                      checked={selectedVendor === app._id}
                      onChange={(e) => setSelectedVendor(e.target.value)}
                    />
                    <div className="vendor-card">
                      <div className="vendor-name">
                        <strong>{app.vendor?.companyName || conflictItem.vendorName}</strong>
                        {app.vendor?.firstName && app.vendor?.lastName && (
                          <span> ({app.vendor.firstName} {app.vendor.lastName})</span>
                        )}
                      </div>
                      <div className="vendor-details">
                        <p><strong>Booth Location:</strong> {conflictItem.boothLocation}</p>
                        <p><strong>Booth Size:</strong> {conflictItem.boothSize}</p>
                        <p><strong>Duration:</strong> {formatDateTime(app.startDate)} - {formatDateTime(app.endDate)}</p>
                        <p><strong>Contact:</strong> {app.vendor?.email}</p>
                      </div>
                    </div>
                  </label>
                );
              }) || <p>No voting options available</p>}
            </div>

            <div className="voting-actions">
              <button 
                type="button" 
                onClick={() => {
                  setShowVotingModal(false);
                  setSelectedVendor('');
                }}
                className="cancel-button"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={() => handleVote(votingPoll._id)}
                disabled={!selectedVendor}
                className="submit-vote-button"
              >
                Submit Vote
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorPollManagement;
