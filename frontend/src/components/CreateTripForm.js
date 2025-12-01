import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import './CreateTripForm.css';

const CreateTripForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    price: '',
    startDateTime: '',
    endDateTime: '',
    shortDescription: '',
    capacity: '',
    registrationDeadline: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Trip name is required';
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Location is required';
    }

    if (!formData.price || formData.price <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }

    if (!formData.startDateTime) {
      newErrors.startDateTime = 'Start date and time is required';
    }

    if (!formData.endDateTime) {
      newErrors.endDateTime = 'End date and time is required';
    }

    if (formData.startDateTime && formData.endDateTime) {
      const startDate = new Date(formData.startDateTime);
      const endDate = new Date(formData.endDateTime);
      if (endDate <= startDate) {
        newErrors.endDateTime = 'End date must be after start date';
      }
    }

    if (!formData.shortDescription.trim()) {
      newErrors.shortDescription = 'Short description is required';
    } else if (formData.shortDescription.length > 500) {
      newErrors.shortDescription = 'Description must be 500 characters or less';
    }

    if (!formData.capacity || formData.capacity < 1) {
      newErrors.capacity = 'Capacity must be at least 1';
    }

    if (!formData.registrationDeadline) {
      newErrors.registrationDeadline = 'Registration deadline is required';
    }

    if (formData.registrationDeadline && formData.startDateTime) {
      const regDeadline = new Date(formData.registrationDeadline);
      const startDate = new Date(formData.startDateTime);
      if (regDeadline >= startDate) {
        newErrors.registrationDeadline = 'Registration deadline must be before start date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const tripData = {
        ...formData,
        price: parseFloat(formData.price),
        capacity: parseInt(formData.capacity)
      };
      
      await eventAPI.createTrip(tripData, token);
      
      // Reset form
      setFormData({
        name: '',
        location: '',
        price: '',
        startDateTime: '',
        endDateTime: '',
        shortDescription: '',
        capacity: '',
        registrationDeadline: ''
      });

      onSuccess('Trip created successfully!');
    } catch (error) {
      const errorMessage = error.message || 'Failed to create trip. Please try again.';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-trip-form">
      <h2>Create New Trip</h2>
      <p className="form-description">
        Create a new trip event with all the necessary details including pricing and capacity.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Trip Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={errors.name ? 'error' : ''}
            placeholder="Enter trip name"
            required
          />
          {errors.name && <span className="error-text">{errors.name}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className={errors.location ? 'error' : ''}
              placeholder="Enter trip location"
              required
            />
            {errors.location && <span className="error-text">{errors.location}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="price">Price (EGP) *</label>
            <input
              type="number"
              id="price"
              name="price"
              value={formData.price}
              onChange={handleInputChange}
              className={errors.price ? 'error' : ''}
              placeholder="0.00"
              min="0"
              step="0.01"
              required
            />
            {errors.price && <span className="error-text">{errors.price}</span>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startDateTime">Start Date & Time *</label>
            <input
              type="datetime-local"
              id="startDateTime"
              name="startDateTime"
              value={formData.startDateTime}
              onChange={handleInputChange}
              className={errors.startDateTime ? 'error' : ''}
              required
            />
            {errors.startDateTime && <span className="error-text">{errors.startDateTime}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="endDateTime">End Date & Time *</label>
            <input
              type="datetime-local"
              id="endDateTime"
              name="endDateTime"
              value={formData.endDateTime}
              onChange={handleInputChange}
              className={errors.endDateTime ? 'error' : ''}
              required
            />
            {errors.endDateTime && <span className="error-text">{errors.endDateTime}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="shortDescription">Short Description *</label>
          <textarea
            id="shortDescription"
            name="shortDescription"
            value={formData.shortDescription}
            onChange={handleInputChange}
            className={errors.shortDescription ? 'error' : ''}
            placeholder="Enter a brief description of the trip"
            rows="4"
            maxLength="500"
            required
          />
          <div className="char-count">
            {formData.shortDescription.length}/500 characters
          </div>
          {errors.shortDescription && <span className="error-text">{errors.shortDescription}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="capacity">Capacity *</label>
            <input
              type="number"
              id="capacity"
              name="capacity"
              value={formData.capacity}
              onChange={handleInputChange}
              className={errors.capacity ? 'error' : ''}
              placeholder="Maximum number of participants"
              min="1"
              required
            />
            {errors.capacity && <span className="error-text">{errors.capacity}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="registrationDeadline">Registration Deadline *</label>
            <input
              type="datetime-local"
              id="registrationDeadline"
              name="registrationDeadline"
              value={formData.registrationDeadline}
              onChange={handleInputChange}
              className={errors.registrationDeadline ? 'error' : ''}
              required
            />
            {errors.registrationDeadline && <span className="error-text">{errors.registrationDeadline}</span>}
          </div>
        </div>

        {errors.submit && (
          <div className="error-message">
            {errors.submit}
          </div>
        )}

        <button 
          type="submit" 
          className="submit-button"
          disabled={loading}
        >
          {loading ? 'Creating Trip...' : 'Create Trip'}
        </button>
      </form>
    </div>
  );
};

export default CreateTripForm;
