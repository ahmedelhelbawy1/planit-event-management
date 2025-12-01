import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './EditGymSessionModal.css';

const EditGymSessionModal = ({ session, onClose, onSuccess }) => {
  const gymSession = session; // Backwards compatibility
  const [formData, setFormData] = useState(gymSession || {
    date: '',
    time: '',
    duration: '',
    type: 'yoga',
    maxParticipants: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (gymSession) {
      setFormData({
        ...gymSession,
        date: new Date(gymSession.date).toISOString().split('T')[0]
      });
    }
  }, [gymSession]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.date) newErrors.date = 'Date is required';
    if (!formData.time) newErrors.time = 'Time is required';
    if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(formData.time)) {
      newErrors.time = 'Time must be in HH:MM format (24-hour)';
    }
    if (!formData.duration || formData.duration < 15 || formData.duration > 180) {
      newErrors.duration = 'Duration must be between 15 and 180 minutes';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      // Only send date, time, and duration as per backend restrictions
      const gymSessionData = {
        date: formData.date,
        time: formData.time,
        duration: parseInt(formData.duration)
      };
      await eventAPI.updateGymSession(gymSession._id, gymSessionData, token);
      onSuccess();
      onClose();
    } catch (error) {
      const errorMessage = error.message || 'Failed to update gym session. Please try again.';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  if (!gymSession) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Edit Gym Session</h2>
          <button className="modal-close-button" onClick={onClose}>&times;</button>
        </div>
        <p className="edit-note">Note: Only date, time, and duration can be edited.</p>
        <form onSubmit={handleSubmit} className="edit-form">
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
                min="15"
                max="180"
              />
              {errors.duration && <span className="error-text">{errors.duration}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="type">Session Type</label>
              <input
                type="text"
                id="type"
                name="type"
                value={formData.type}
                disabled
                className="disabled-field"
              />
              <span className="field-note">Cannot be changed</span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="maxParticipants">Max Number of Participants</label>
            <input
              type="number"
              id="maxParticipants"
              name="maxParticipants"
              value={formData.maxParticipants}
              disabled
              className="disabled-field"
            />
            <span className="field-note">Cannot be changed</span>
          </div>

          {errors.submit && <span className="error-text">{errors.submit}</span>}

          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Updating...' : 'Update Gym Session'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditGymSessionModal;
