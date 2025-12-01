import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import './CreateGymSessionForm.css';

const CreateGymSessionForm = ({ onSuccess, onError }) => {
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    duration: '',
    type: 'yoga',
    maxParticipants: ''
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

    if (!formData.date) {
      newErrors.date = 'Date is required';
    }

    if (!formData.time) {
      newErrors.time = 'Time is required';
    } else if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(formData.time)) {
      newErrors.time = 'Time must be in HH:MM format (24-hour)';
    }

    if (!formData.duration || formData.duration < 15 || formData.duration > 180) {
      newErrors.duration = 'Duration must be between 15 and 180 minutes';
    }

    if (!formData.type) {
      newErrors.type = 'Session type is required';
    }

    if (!formData.maxParticipants || formData.maxParticipants < 1 || formData.maxParticipants > 50) {
      newErrors.maxParticipants = 'Max participants must be between 1 and 50';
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
      const gymSessionData = {
        ...formData,
        duration: parseInt(formData.duration),
        maxParticipants: parseInt(formData.maxParticipants)
      };
      
      await eventAPI.createGymSession(gymSessionData, token);
      
      // Reset form
      setFormData({
        date: '',
        time: '',
        duration: '',
        type: 'yoga',
        maxParticipants: ''
      });

      onSuccess('Gym session created successfully!');
    } catch (error) {
      const errorMessage = error.message || 'Failed to create gym session. Please try again.';
      onError(errorMessage);
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="create-gym-session-form">
      <h3>Create New Gym Session</h3>
      
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="date">Date *</label>
          <input
            type="date"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleInputChange}
            className={errors.date ? 'error' : ''}
            required
          />
          {errors.date && <span className="error-text">{errors.date}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="time">Time *</label>
          <input
            type="time"
            id="time"
            name="time"
            value={formData.time}
            onChange={handleInputChange}
            className={errors.time ? 'error' : ''}
            required
          />
          {errors.time && <span className="error-text">{errors.time}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="duration">Duration (minutes) *</label>
          <input
            type="number"
            id="duration"
            name="duration"
            value={formData.duration}
            onChange={handleInputChange}
            className={errors.duration ? 'error' : ''}
            placeholder="60"
            min="15"
            max="180"
            required
          />
          {errors.duration && <span className="error-text">{errors.duration}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="type">Session Type *</label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleInputChange}
            className={errors.type ? 'error' : ''}
            required
          >
            <option value="yoga">Yoga</option>
            <option value="pilates">Pilates</option>
            <option value="aerobics">Aerobics</option>
            <option value="Zumba">Zumba</option>
            <option value="cross circuit">Cross Circuit</option>
            <option value="kick-boxing">Kick-boxing</option>
          </select>
          {errors.type && <span className="error-text">{errors.type}</span>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="maxParticipants">Max Number of Participants *</label>
        <input
          type="number"
          id="maxParticipants"
          name="maxParticipants"
          value={formData.maxParticipants}
          onChange={handleInputChange}
          className={errors.maxParticipants ? 'error' : ''}
          placeholder="20"
          min="1"
          max="50"
          required
        />
        {errors.maxParticipants && <span className="error-text">{errors.maxParticipants}</span>}
      </div>

      {errors.submit && (
        <div className="error-message">
          {errors.submit}
        </div>
      )}

      <button type="submit" className="submit-button" disabled={loading}>
        {loading ? 'Creating...' : 'Create Gym Session'}
      </button>
    </form>
  );
};

export default CreateGymSessionForm;
