import React, { useState, useEffect } from 'react';
import { FaStar } from 'react-icons/fa';
import PropTypes from 'prop-types';
import './StarRating.css';

const StarRating = ({ rating, onRatingChange, readOnly = false, size = 24 }) => {
  const [hover, setHover] = useState(null);
  const [currentRating, setCurrentRating] = useState(rating || 0);

  useEffect(() => {
    setCurrentRating(rating || 0);
  }, [rating]);

  const handleClick = (ratingValue) => {
    if (readOnly) return;
    setCurrentRating(ratingValue);
    if (onRatingChange) {
      onRatingChange(ratingValue);
    }
  };

  return (
    <div className="flex">
      {[...Array(5)].map((_, index) => {
        const ratingValue = index + 1;
        return (
          <label key={index} className="cursor-pointer">
            <input
              type="radio"
              name="rating"
              value={ratingValue}
              onClick={() => handleClick(ratingValue)}
              className="hidden"
              disabled={readOnly}
            />
            <FaStar
              className="star"
              color={ratingValue <= (hover || currentRating) ? '#ffc107' : '#e4e5e9'}
              size={size}
              onMouseEnter={() => !readOnly && setHover(ratingValue)}
              onMouseLeave={() => !readOnly && setHover(null)}
            />
          </label>
        );
      })}
    </div>
  );
};

StarRating.propTypes = {
  rating: PropTypes.number,
  onRatingChange: PropTypes.func,
  readOnly: PropTypes.bool,
  size: PropTypes.number
};

export default StarRating;
