import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './EditGymSessionModal.css';

const EditGymSessionModal = ({ gymSession, isOpen, onClose, onSuccess }) => {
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
    if (!formData.type) newErrors.type = 'Session type is required';
    if (!formData.maxParticipants || formData.maxParticipants < 1 || formData.maxParticipants > 50) {
      newErrors.maxParticipants = 'Max participants must be between 1 and 50';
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
      const gymSessionData = {
        ...formData,
        duration: parseInt(formData.duration),
        maxParticipants: parseInt(formData.maxParticipants)
      };
      await eventAPI.updateGymSession(gymSession._id, gymSessionData, token);
      onSuccess('Gym session updated successfully!');
      onClose();
    } catch (error) {
      const errorMessage = error.message || 'Failed to update gym session. Please try again.';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Edit Gym Session</h2>
          <button className="modal-close-button" onClick={onClose}>&times;</button>
        </div>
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
              <label htmlFor="type">Session Type *</label>
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className={errors.type ? 'error' : ''}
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
              min="1"
              max="50"
            />
            {errors.maxParticipants && <span className="error-text">{errors.maxParticipants}</span>}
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
