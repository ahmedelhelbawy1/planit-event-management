import React, { useState, useEffect } from 'react';
import { vendorPollAPI } from '../services/api';
import './VendorPollManagement.css';

const VendorPollManagement = () => {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchPolls();
  }, []);

  const fetchPolls = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await vendorPollAPI.getPolls('', token);
      setPolls(response.data.polls || []);
    } catch (error) {
      showMessage('error', error.message || 'Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const handleClosePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to close this poll?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await vendorPollAPI.closePoll(pollId, token);
      showMessage('success', 'Poll closed successfully');
      await fetchPolls();
    } catch (error) {
      showMessage('error', error.message || 'Failed to close poll');
    }
  };

  const handleDeletePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to delete this poll? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await vendorPollAPI.deletePoll(pollId, token);
      showMessage('success', 'Poll deleted successfully');
      await fetchPolls();
    } catch (error) {
      showMessage('error', error.message || 'Failed to delete poll');
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getWinner = (poll) => {
    if (!poll.voteResults || poll.totalVotes === 0) return null;
    
    let maxVotes = 0;
    let winnerId = null;

    Object.entries(poll.voteResults).forEach(([vendorId, data]) => {
      if (data.count > maxVotes) {
        maxVotes = data.count;
        winnerId = vendorId;
      }
    });

    return winnerId ? poll.vendors.find(v => v._id === winnerId) : null;
  };

  if (loading) {
    return <div className="poll-mgmt-loading">Loading polls...</div>;
  }

  return (
    <div className="vendor-poll-management">
      <div className="poll-mgmt-header">
        <div>
          <h2>Vendor Poll Management</h2>
          <p className="poll-info-text">
            Polls are automatically created when two vendors apply for the same booth at the same duration.
            You can view, close, or delete polls here.
          </p>
        </div>
      </div>

      {message.text && (
        <div className={`poll-mgmt-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="polls-grid">
        {polls.length === 0 ? (
          <div className="no-polls-mgmt">
            <p>No polls created yet. Create your first poll!</p>
          </div>
        ) : (
          polls.map(poll => {
            const winner = getWinner(poll);
            
            return (
              <div key={poll._id} className="poll-mgmt-card">
                <div className="poll-mgmt-card-header">
                  <h3>{poll.title}</h3>
                  <span className={`status-badge ${poll.status}`}>
                    {poll.status === 'active' ? 'Active' : 'Closed'}
                  </span>
                </div>

                <p className="poll-mgmt-description">{poll.description}</p>

                <div className="poll-mgmt-info">
                  <div className="info-item">
                    <strong>Duration:</strong>
                    <span>{formatDate(poll.duration.startDate)} - {formatDate(poll.duration.endDate)}</span>
                  </div>
                  <div className="info-item">
                    <strong>Location:</strong>
                    <span>{poll.location}</span>
                  </div>
                  <div className="info-item">
                    <strong>Deadline:</strong>
                    <span>{formatDate(poll.pollDeadline)}</span>
                  </div>
                  <div className="info-item">
                    <strong>Total Votes:</strong>
                    <span>{poll.totalVotes || 0}</span>
                  </div>
                </div>

                <div className="poll-results">
                  <strong>Results:</strong>
                  {poll.vendors.map(vendor => {
                    const voteData = poll.voteResults[vendor._id] || { count: 0, percentage: 0 };
                    const isWinner = winner && winner._id === vendor._id && poll.status === 'closed';

                    return (
                      <div key={vendor._id} className={`result-item ${isWinner ? 'winner' : ''}`}>
                        <div className="result-vendor">
                          {isWinner && <span className="winner-badge">🏆</span>}
                          {vendor.companyName}
                        </div>
                        <div className="result-votes">
                          <div className="result-bar">
                            <div 
                              className="result-bar-fill" 
                              style={{ width: `${voteData.percentage}%` }}
                            />
                          </div>
                          <span className="result-text">
                            {voteData.count} votes ({voteData.percentage}%)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="poll-mgmt-actions">
                  {poll.status === 'active' && (
                    <button 
                      className="close-poll-btn"
                      onClick={() => handleClosePoll(poll._id)}
                    >
                      Close Poll
                    </button>
                  )}
                  <button 
                    className="delete-poll-btn"
                    onClick={() => handleDeletePoll(poll._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

export default VendorPollManagement;

