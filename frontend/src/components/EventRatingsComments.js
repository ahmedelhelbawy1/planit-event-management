import React, { useState } from 'react';
import { ratingCommentAPI, moderationAPI } from '../services/api';
import './EventRatingsComments.css';

const EventRatingsComments = ({ event, eventType, user, onUpdate }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const hasEnded = () => {
    return new Date() > new Date(event.endDateTime);
  };

  const userAttended = () => {
    if (!user || !event.registrations) return false;
    return event.registrations.some(reg => 
      reg.userId && reg.userId.toString() === user._id.toString()
    );
  };

  const canRateOrComment = () => {
    if (!user) return false;
    if (!hasEnded()) return false;
    
    // All event types require attendance/registration to rate or comment
    return userAttended();
  };

  const userHasRated = () => {
    if (!user || !event.ratings) return false;
    return event.ratings.some(r => 
      r.user && (r.user._id || r.user).toString() === user._id.toString()
    );
  };

  const getUserRating = () => {
    if (!user || !event.ratings) return 0;
    const userRating = event.ratings.find(r => 
      r.user && (r.user._id || r.user).toString() === user._id.toString()
    );
    return userRating ? userRating.rating : 0;
  };

  const handleSubmitRating = async () => {
    if (!rating || rating < 1 || rating > 5) {
      showMessage('error', 'Please select a rating between 1 and 5 stars');
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem('token');
      await ratingCommentAPI.rateEvent(eventType, event._id, rating, token);
      showMessage('success', 'Rating submitted successfully!');
      setRating(0);
      if (onUpdate) onUpdate();
    } catch (error) {
      showMessage('error', error.message || 'Failed to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    
    if (!comment.trim()) {
      showMessage('error', 'Please enter a comment');
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem('token');
      await ratingCommentAPI.commentOnEvent(eventType, event._id, comment.trim(), token);
      showMessage('success', 'Comment added successfully!');
      setComment('');
      setShowCommentForm(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      showMessage('error', error.message || 'Failed to submit comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await ratingCommentAPI.deleteComment(eventType, event._id, commentId, token);
      showMessage('success', 'Comment deleted successfully');
      if (onUpdate) onUpdate();
    } catch (error) {
      showMessage('error', error.message || 'Failed to delete comment');
    }
  };

  const renderStars = (rating, interactive = false) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span
          key={i}
          className={`star ${i <= (interactive ? (hoverRating || rating) : rating) ? 'filled' : ''}`}
          onClick={interactive ? () => setRating(i) : undefined}
          onMouseEnter={interactive ? () => setHoverRating(i) : undefined}
          onMouseLeave={interactive ? () => setHoverRating(0) : undefined}
          style={{ cursor: interactive ? 'pointer' : 'default' }}
        >
          ★
        </span>
      );
    }
    return <div className="stars-container">{stars}</div>;
  };

  return (
    <div className="event-ratings-comments">
      {/* Average Rating Display */}
      {event.averageRating && parseFloat(event.averageRating) > 0 && (
        <div className="average-rating">
          <h4>Average Rating</h4>
          <div className="rating-display">
            {renderStars(Math.round(parseFloat(event.averageRating)))}
            <span className="rating-number">{event.averageRating} / 5.0</span>
            <span className="rating-count">({event.ratings?.length || 0} ratings)</span>
          </div>
        </div>
      )}

      {/* Rating Form */}
      {canRateOrComment() && !userHasRated() && (
        <div className="rating-form">
          <h4>Rate This Event</h4>
          <div className="rating-input">
            {renderStars(rating, true)}
            <button 
              className="submit-rating-btn"
              onClick={handleSubmitRating}
              disabled={!rating || submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </div>
      )}

      {userHasRated() && (
        <div className="user-rating-display">
          <p>Your rating: {renderStars(getUserRating())}</p>
        </div>
      )}

      {/* Comments Section */}
      <div className="comments-section">
        <h4>Comments ({event.comments?.filter(c => !c.isDeleted).length || 0})</h4>
        
        {/* Add Comment Button/Form */}
        {canRateOrComment() && (
          <div className="add-comment">
            {!showCommentForm ? (
              <button 
                className="show-comment-form-btn"
                onClick={() => setShowCommentForm(true)}
              >
                Add a Comment
              </button>
            ) : (
              <form onSubmit={handleSubmitComment} className="comment-form">
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your thoughts about this event..."
                  maxLength={1000}
                  rows={4}
                  required
                />
                <div className="comment-form-actions">
                  <span className="char-count">{comment.length}/1000</span>
                  <div>
                    <button 
                      type="button" 
                      className="cancel-btn"
                      onClick={() => {
                        setShowCommentForm(false);
                        setComment('');
                      }}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="submit-btn"
                      disabled={submitting || !comment.trim()}
                    >
                      {submitting ? 'Posting...' : 'Post Comment'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {!canRateOrComment() && user && !hasEnded() && (
          <p className="info-message">You can rate and comment after the event ends.</p>
        )}

        {!canRateOrComment() && user && hasEnded() && (eventType === 'workshop' || eventType === 'trip') && !userAttended() && (
          <p className="info-message">Only attendees can rate and comment on this event.</p>
        )}

        {/* Comments List */}
        <div className="comments-list">
          {event.comments && event.comments.filter(c => !c.isDeleted).length === 0 ? (
            <p className="no-comments">No comments yet. Be the first to comment!</p>
          ) : (
            event.comments
              ?.filter(c => !c.isDeleted)
              .sort((a, b) => new Date(b.commentedAt) - new Date(a.commentedAt))
              .map((commentObj) => (
                <div key={commentObj._id} className="comment">
                  <div className="comment-header">
                    <span className="comment-author">
                      {commentObj.user?.firstName && commentObj.user?.lastName
                        ? `${commentObj.user.firstName} ${commentObj.user.lastName}`
                        : commentObj.user?.username || 'Anonymous'}
                    </span>
                    <span className="comment-date">
                      {new Date(commentObj.commentedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="comment-text">{commentObj.text}</p>
                  {user && user.userType === 'Admin' && (
                    <button
                      className="delete-comment-btn"
                      onClick={() => handleDeleteComment(commentObj._id)}
                      title="Delete comment"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))
          )}
        </div>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  );
};

export default EventRatingsComments;

