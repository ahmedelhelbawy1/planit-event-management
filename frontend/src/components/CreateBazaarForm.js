import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import './CreateBazaarForm.css';

const CreateBazaarForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    startDateTime: '',
    endDateTime: '',
    location: '',
    shortDescription: '',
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
      newErrors.name = 'Bazaar name is required';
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

    if (!formData.location.trim()) {
      newErrors.location = 'Location is required';
    }

    if (!formData.shortDescription.trim()) {
      newErrors.shortDescription = 'Short description is required';
    } else if (formData.shortDescription.length > 500) {
      newErrors.shortDescription = 'Description must be 500 characters or less';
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
      await eventAPI.createBazaar(formData, token);
      
      // Reset form
      setFormData({
        name: '',
        startDateTime: '',
        endDateTime: '',
        location: '',
        shortDescription: '',
        registrationDeadline: ''
      });

      onSuccess('Bazaar created successfully!');
    } catch (error) {
      const errorMessage = error.message || 'Failed to create bazaar. Please try again.';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-bazaar-form">
      <h2>Create New Bazaar</h2>
      <p className="form-description">
        Create a new bazaar event with all the necessary details.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Bazaar Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={errors.name ? 'error' : ''}
            placeholder="Enter bazaar name"
            required
          />
          {errors.name && <span className="error-text">{errors.name}</span>}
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
          <label htmlFor="location">Location *</label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleInputChange}
            className={errors.location ? 'error' : ''}
            placeholder="Enter bazaar location"
            required
          />
          {errors.location && <span className="error-text">{errors.location}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="shortDescription">Short Description *</label>
          <textarea
            id="shortDescription"
            name="shortDescription"
            value={formData.shortDescription}
            onChange={handleInputChange}
            className={errors.shortDescription ? 'error' : ''}
            placeholder="Enter a brief description of the bazaar"
            rows="4"
            maxLength="500"
            required
          />
          <div className="char-count">
            {formData.shortDescription.length}/500 characters
          </div>
          {errors.shortDescription && <span className="error-text">{errors.shortDescription}</span>}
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
          {loading ? 'Creating Bazaar...' : 'Create Bazaar'}
        </button>
      </form>
    </div>
  );
};

export default CreateBazaarForm;
