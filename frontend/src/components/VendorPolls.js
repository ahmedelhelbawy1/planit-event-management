import React, { useState, useEffect } from 'react';
import { vendorPollAPI } from '../services/api';
import './VendorPolls.css';

const VendorPolls = () => {
  const [polls, setPolls] = useState([]);
  const [selectedPoll, setSelectedPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [voting, setVoting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadPolls();
  }, []);

  const loadPolls = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await vendorPollAPI.getActivePolls(token);
      setPolls(response.data.polls);
    } catch (error) {
      setError('Failed to load polls');
      console.error('Error loading polls:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPollDetails = async (pollId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await vendorPollAPI.getPollById(pollId, token);
      setSelectedPoll(response.data.poll);
    } catch (error) {
      setError('Failed to load poll details');
      console.error('Error loading poll details:', error);
    }
  };

  const handleVote = async (selectedApplicationId) => {
    if (!selectedPoll) return;

    try {
      setVoting(true);
      const token = localStorage.getItem('token');
      await vendorPollAPI.voteInPoll(selectedPoll._id, selectedApplicationId, token);
      
      setSuccessMessage('Vote submitted successfully!');
      
      // Reload poll details to update voting status
      await loadPollDetails(selectedPoll._id);
      
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to submit vote');
      console.error('Error voting:', error);
    } finally {
      setVoting(false);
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

  const getTimeRemaining = (endDate) => {
    const now = new Date();
    const end = new Date(endDate);
    const diff = end - now;
    
    if (diff <= 0) return 'Ended';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} remaining`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} remaining`;
    return 'Less than 1 hour remaining';
  };

  if (loading) {
    return (
      <div className="vendor-polls">
        <h2>Vendor Booth Polls</h2>
        <div className="loading">Loading polls...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="vendor-polls">
        <h2>Vendor Booth Polls</h2>
        <div className="error">{error}</div>
        <button onClick={loadPolls} className="retry-button">Retry</button>
      </div>
    );
  }

  if (polls.length === 0) {
    return (
      <div className="vendor-polls">
        <h2>Vendor Booth Polls</h2>
        <div className="no-polls">
          <h3>No Active Polls</h3>
          <p>There are no active vendor booth polls at the moment.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="vendor-polls">
      <div className="polls-header">
        <h2>Vendor Booth Polls</h2>
        <p>Help choose which vendors get booth locations when conflicts occur</p>
      </div>

      <div className="polls-content">
        {/* Polls List */}
        <div className="polls-list">
          <h3>Active Polls</h3>
          {polls.map((poll) => (
            <div 
              key={poll._id} 
              className={`poll-item ${selectedPoll?._id === poll._id ? 'selected' : ''}`}
              onClick={() => loadPollDetails(poll._id)}
            >
              <h4>{poll.title}</h4>
              <p className="poll-description">{poll.description}</p>
              <div className="poll-meta">
                <span className="time-remaining">{getTimeRemaining(poll.endsAt)}</span>
                <span className="total-votes">{poll.votes?.length || 0} votes</span>
              </div>
            </div>
          ))}
        </div>

        {/* Poll Details */}
        {selectedPoll && (
          <div className="poll-details">
            <div className="poll-header">
              <h3>{selectedPoll.title}</h3>
              <p>{selectedPoll.description}</p>
              <div className="poll-info">
                <span>Created: {formatDateTime(selectedPoll.createdAt)}</span>
                <span>Ends: {formatDateTime(selectedPoll.endsAt)}</span>
                <span>Total Votes: {selectedPoll.votes?.length || 0}</span>
              </div>
            </div>

            {successMessage && (
              <div className="success-message">{successMessage}</div>
            )}

            {selectedPoll.hasVoted ? (
              <div className="voted-status">
                <h4>You have already voted in this poll</h4>
                <p>Your vote has been recorded. Thank you for participating!</p>
              </div>
            ) : new Date() > new Date(selectedPoll.endsAt) ? (
              <div className="poll-ended">
                <h4>This poll has ended</h4>
                <p>Voting is no longer available for this poll.</p>
              </div>
            ) : (
              <div className="voting-section">
                <h4>Cast Your Vote</h4>
                <p>Choose which vendor should get the booth location:</p>
                
                <div className="vendor-options">
                  {selectedPoll.conflictingApplications.map((app) => (
                    <div key={app.application._id} className="vendor-option">
                      <div className="vendor-info">
                        <h5>{app.vendorName}</h5>
                        <p><strong>Location:</strong> {app.boothLocation}</p>
                        <p><strong>Size:</strong> {app.boothSize}</p>
                        <p><strong>Duration:</strong> {app.duration} week{app.duration > 1 ? 's' : ''}</p>
                        <p><strong>Period:</strong> {formatDateTime(app.startDate)} - {formatDateTime(app.endDate)}</p>
                        {app.application.attendees && app.application.attendees.length > 0 && (
                          <p><strong>Attendees:</strong> {app.application.attendees.map(a => a.name).join(', ')}</p>
                        )}
                      </div>
                      <button 
                        className="vote-button"
                        onClick={() => handleVote(app.application._id)}
                        disabled={voting}
                      >
                        {voting ? 'Voting...' : 'Vote for this Vendor'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorPolls;
