import React from 'react';
import PropTypes from 'prop-types';
import StarRating from './StarRating';
import './ReviewList.css';

const ReviewList = ({ reviews, loading, onLoadMore, hasMore }) => {
  if (loading && reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
        <p className="mt-2 text-gray-600">Loading reviews...</p>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No reviews yet. Be the first to review!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map((review) => (
        <div key={review._id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <h4 className="font-medium text-gray-900">{review.userName}</h4>
              <p className="text-sm text-gray-500">{review.userRole}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end">
                <StarRating rating={review.rating} readOnly size={16} />
                <span className="ml-2 text-sm text-gray-600">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          {review.comment && (
            <p className="mt-2 text-gray-700">{review.comment}</p>
          )}
        </div>
      ))}
      
      {hasMore && (
        <div className="text-center mt-4">
          <button
            onClick={onLoadMore}
            disabled={loading}
            className="px-4 py-2 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load More Reviews'}
          </button>
        </div>
      )}
    </div>
  );
};

ReviewList.propTypes = {
  reviews: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      userName: PropTypes.string.isRequired,
      userRole: PropTypes.string.isRequired,
      rating: PropTypes.number.isRequired,
      comment: PropTypes.string,
      createdAt: PropTypes.string.isRequired
    })
  ),
  loading: PropTypes.bool,
  onLoadMore: PropTypes.func,
  hasMore: PropTypes.bool
};

ReviewList.defaultProps = {
  reviews: [],
  loading: false,
  hasMore: false
};

export default ReviewList;
