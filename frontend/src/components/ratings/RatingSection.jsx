import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import StarRating from './StarRating';
import ReviewList from './ReviewList';
import { submitRating, getEventRatings, getUserRating } from '../../services/ratingService';
import './RatingSection.css';

const RatingSection = ({ eventType, eventId }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [userReview, setUserReview] = useState(null);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);

  // ───────── Load user from localStorage once ─────────
  useEffect(() => {
    const rawUser = localStorage.getItem('user');
    try {
      const user = rawUser ? JSON.parse(rawUser) : null;
      console.log('RatingSection currentUser:', user);
      setCurrentUser(user);
    } catch (err) {
      console.error('Failed to parse user from localStorage:', err);
      setCurrentUser(null);
    }
  }, []);

  // ───────── Who is allowed to review? ─────────
  // From your schema:
  // ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor', 'Admin', 'EventsOffice', 'Pending']
  const allowedReviewerTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];

  const canReview =
    !!currentUser &&
    !!currentUser.userType &&
    allowedReviewerTypes.includes(currentUser.userType);

  console.log('RatingSection role check:', currentUser?.userType, 'canReview =', canReview);

  // ───────── Load all reviews for this event ─────────
  const loadReviews = async (pageNum = 1) => {
    try {
      setLoading(true);
      const response = await getEventRatings(eventType, eventId, pageNum);

      if (pageNum === 1) {
        setReviews(response.data.ratings);
      } else {
        setReviews(prev => [...prev, ...response.data.ratings]);
      }

      setAverageRating(response.data.averageRating || 0);
      setTotalRatings(response.data.totalRatings || 0);
      setHasMore(response.data.totalPages > pageNum);
      setPage(pageNum);
    } catch (err) {
      console.error('Error loading reviews:', err);
      setError('Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  // ───────── Load current user's review (only if allowed) ─────────
  const loadUserReview = async () => {
    if (!currentUser || !canReview) return;

    try {
      const response = await getUserRating(eventType, eventId);
      if (response.data) {
        setUserReview(response.data);
        setRating(response.data.rating);
        setComment(response.data.comment || '');
      } else {
        setUserReview(null);
        setRating(0);
        setComment('');
      }
    } catch (err) {
      console.error('Error loading user review:', err);
    }
  };

  // always load list of reviews when event changes
  useEffect(() => {
    loadReviews(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventType, eventId]);

  // load personal review only when user / role / event changes
  useEffect(() => {
    if (currentUser && canReview) {
      loadUserReview();
    } else {
      setUserReview(null);
      setRating(0);
      setComment('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, canReview, eventType, eventId]);

  // ───────── Handlers ─────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      setError('Please log in to submit a review.');
      return;
    }

    if (!canReview) {
      setError('Your account type is not allowed to submit reviews.');
      return;
    }

    if (rating === 0) {
      setError('Please select a rating.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setSuccess('');

      const res = await submitRating(eventType, eventId, rating, comment);

      if (res?.success) {
        setSuccess('Review submitted successfully!');
        await Promise.all([loadReviews(1), loadUserReview()]);
        // Auto-close after success
        setTimeout(() => {
          setShowModal(false);
          setSuccess('');
        }, 1000);
      } else {
        setError(res?.message || 'Failed to submit review.');
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      setError('Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadMore = () => {
    loadReviews(page + 1);
  };

  const averageRatingDisplay = Number(averageRating || 0).toFixed(1);

  // ───────── Render ─────────
  return (
    <div className="rating-section">
      {/* Header (no duplicate stars, just summary + button) */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Event Reviews</h2>
          <p className="text-sm text-gray-600 mt-1">
            {totalRatings === 0
              ? 'No reviews yet. Be the first to review!'
              : `${totalRatings} review${totalRatings !== 1 ? 's' : ''} • Avg rating ${averageRatingDisplay}`}
          </p>
        </div>

        {/* Button ONLY for Student / Staff / TA / Professor */}
        {canReview && (
          <button
            onClick={() => {
              setError('');
              setSuccess('');
              setShowModal(true);
            }}
            className="write-review-btn"
          >
            {userReview ? 'Update Your Review' : 'Write a Review'}
          </button>
        )}
      </div>

      {/* Reviews list */}
      <ReviewList
        reviews={reviews}
        loading={loading}
        onLoadMore={handleLoadMore}
        hasMore={hasMore && !loading}
      />

      {/* Review Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-xl mb-4">
              {userReview ? 'Update Your Review' : 'Write a Review'}
            </h3>

            {/* Error alert */}
            {error && (
              <div className="alert alert-error mb-4">
                <span>{error}</span>
              </div>
            )}

            {/* Success alert */}
            {success && (
              <div className="alert alert-success mb-4">
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text">Your Rating</span>
                </label>
                <StarRating
                  rating={rating}
                  onRatingChange={setRating}
                  readOnly={false}
                />
              </div>

              <div className="form-control mb-6">
                <label className="label">
                  <span className="label-text">Your Review (Optional)</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-32 w-full"
                  placeholder="Share your experience..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              <div className="modal-action">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || rating === 0}
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

RatingSection.propTypes = {
  eventType: PropTypes.oneOf([
    'Bazaar',
    'Trip',
    'Workshop',
    'Conference',
    'GymSession',
    'Booth',
  ]).isRequired,
  eventId: PropTypes.string.isRequired,
};

export default RatingSection;
