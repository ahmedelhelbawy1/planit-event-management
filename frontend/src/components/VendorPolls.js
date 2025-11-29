import React, { useState, useEffect } from 'react';
import { vendorPollAPI } from '../services/api';
import './VendorPolls.css';

const VendorPolls = ({ user }) => {
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [filter, setFilter] = useState('active');
  const [votingFor, setVotingFor] = useState(null);

  useEffect(() => {
    fetchPolls();
  }, [filter]);

  const fetchPolls = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await vendorPollAPI.getPolls(filter, token);
      setPolls(response.data.polls || []);
    } catch (error) {
      showMessage('error', error.message || 'Failed to load polls');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (pollId, vendorId) => {
    if (!window.confirm('Are you sure you want to vote for this vendor?')) {
      return;
    }

    try {
      setVotingFor(pollId);
      const token = localStorage.getItem('token');
      await vendorPollAPI.vote(pollId, vendorId, token);
      showMessage('success', 'Vote recorded successfully!');
      await fetchPolls(); // Refresh to show updated results
    } catch (error) {
      showMessage('error', error.message || 'Failed to record vote');
    } finally {
      setVotingFor(null);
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

  const isPollExpired = (poll) => {
    return new Date(poll.pollDeadline) < new Date() || poll.status === 'closed';
  };

  if (loading) {
    return <div className="vendor-polls-loading">Loading polls...</div>;
  }

  return (
    <div className="vendor-polls-container">
      <div className="vendor-polls-header">
        <h2>🗳️ Vendor Booth Polls</h2>
        <p>Vote for vendors you'd like to see set up booths on campus</p>
      </div>

      {message.text && (
        <div className={`vendor-polls-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="vendor-polls-filters">
        <button
          className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
          onClick={() => setFilter('active')}
        >
          Active Polls
        </button>
        <button
          className={`filter-btn ${filter === 'closed' ? 'active' : ''}`}
          onClick={() => setFilter('closed')}
        >
          Closed Polls
        </button>
        <button
          className={`filter-btn ${filter === '' ? 'active' : ''}`}
          onClick={() => setFilter('')}
        >
          All Polls
        </button>
      </div>

      {polls.length === 0 ? (
        <div className="no-polls">
          <p>No polls available at the moment.</p>
        </div>
      ) : (
        <div className="polls-list">
          {polls.map((poll) => {
            const expired = isPollExpired(poll);
            const hasVoted = poll.userVoted;

            return (
              <div key={poll._id} className={`poll-card ${expired ? 'expired' : ''}`}>
                <div className="poll-card-header">
                  <h3>{poll.title}</h3>
                  <span className={`poll-status ${poll.status}`}>
                    {poll.status === 'active' ? '🟢 Active' : '🔴 Closed'}
                  </span>
                </div>

                <p className="poll-description">{poll.description}</p>

                <div className="poll-details">
                  {poll.duration && (
                    <div className="poll-detail">
                      <strong>Duration:</strong> {formatDate(poll.duration.startDate)} - {formatDate(poll.duration.endDate)}
                    </div>
                  )}
                  <div className="poll-detail">
                    <strong>Location:</strong> {poll.location || 'N/A'}
                  </div>
                  <div className="poll-detail">
                    <strong>Voting Deadline:</strong> {formatDate(poll.pollDeadline)}
                  </div>
                  <div className="poll-detail">
                    <strong>Total Votes:</strong> {poll.totalVotes || 0}
                  </div>
                </div>

                {hasVoted && (
                  <div className="voted-badge">
                    ✅ You voted for this poll
                  </div>
                )}

                <div className="poll-vendors">
                  {poll.vendors && poll.vendors.length > 0 ? poll.vendors.map((vendor) => {
                    const voteData = poll.voteResults?.[vendor._id] || { count: 0, percentage: 0 };
                    const isUserChoice = poll.userVotedFor === vendor._id;

                    return (
                      <div key={vendor._id} className={`vendor-option ${isUserChoice ? 'user-choice' : ''}`}>
                        <div className="vendor-info">
                          {vendor.logo && (
                            <img src={vendor.logo} alt={vendor.companyName} className="vendor-logo" />
                          )}
                          <div className="vendor-details">
                            <h4>{vendor.companyName}</h4>
                            <p className="vendor-email">{vendor.email}</p>
                          </div>
                        </div>

                        <div className="vote-section">
                          <div className="vote-stats">
                            <div className="vote-bar-container">
                              <div 
                                className="vote-bar" 
                                style={{ width: `${voteData.percentage}%` }}
                              />
                            </div>
                            <div className="vote-numbers">
                              <span className="vote-count">{voteData.count} votes</span>
                              <span className="vote-percentage">{voteData.percentage}%</span>
                            </div>
                          </div>

                          {!expired && !hasVoted && (
                            <button
                              className="vote-btn"
                              onClick={() => handleVote(poll._id, vendor._id)}
                              disabled={votingFor === poll._id}
                            >
                              {votingFor === poll._id ? 'Voting...' : 'Vote'}
                            </button>
                          )}

                          {isUserChoice && (
                            <span className="your-vote-indicator">✓ Your Vote</span>
                          )}
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="no-vendors">
                      <p>No vendors available for this poll.</p>
                    </div>
                  )}
                </div>

                {expired && !hasVoted && (
                  <div className="poll-expired-notice">
                    This poll has ended. You cannot vote anymore.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VendorPolls;

