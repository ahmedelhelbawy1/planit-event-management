import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './EditConferenceModal.css';

const EditConferenceModal = ({ conference, isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState(conference || {
    name: '',
    startDateTime: '',
    endDateTime: '',
    shortDescription: '',
    fullAgenda: '',
    conferenceWebsiteLink: '',
    requiredBudget: '',
    fundingSource: 'GUC',
    extraRequiredResources: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (conference) {
      setFormData({
        ...conference,
        startDateTime: new Date(conference.startDateTime).toISOString().slice(0, 16),
        endDateTime: new Date(conference.endDateTime).toISOString().slice(0, 16)
      });
    }
  }, [conference]);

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
    if (!formData.name.trim()) newErrors.name = 'Conference name is required';
    if (!formData.startDateTime) newErrors.startDateTime = 'Start date and time is required';
    if (!formData.endDateTime) newErrors.endDateTime = 'End date and time is required';
    if (formData.startDateTime && formData.endDateTime && new Date(formData.startDateTime) >= new Date(formData.endDateTime)) {
      newErrors.endDateTime = 'End date and time must be after start date and time';
    }
    if (!formData.shortDescription.trim()) newErrors.shortDescription = 'Short description is required';
    if (formData.shortDescription.length < 10 || formData.shortDescription.length > 500) {
      newErrors.shortDescription = 'Description must be between 10 and 500 characters';
    }
    if (!formData.fullAgenda.trim()) newErrors.fullAgenda = 'Full agenda is required';
    if (formData.fullAgenda.length < 10 || formData.fullAgenda.length > 2000) {
      newErrors.fullAgenda = 'Full agenda must be between 10 and 2000 characters';
    }
    if (!formData.conferenceWebsiteLink.trim()) newErrors.conferenceWebsiteLink = 'Conference website link is required';
    if (!/^https?:\/\/.+/.test(formData.conferenceWebsiteLink)) {
      newErrors.conferenceWebsiteLink = 'Website link must start with http:// or https://';
    }
    if (!formData.requiredBudget || isNaN(formData.requiredBudget) || parseFloat(formData.requiredBudget) < 0) {
      newErrors.requiredBudget = 'Valid budget is required';
    }
    if (!formData.fundingSource) newErrors.fundingSource = 'Funding source is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const conferenceData = {
        ...formData,
        requiredBudget: parseFloat(formData.requiredBudget)
      };
      await eventAPI.updateConference(conference._id, conferenceData, token);
      onSuccess('Conference updated successfully!');
      onClose();
    } catch (error) {
      const errorMessage = error.message || 'Failed to update conference. Please try again.';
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
          <h2>Edit Conference</h2>
          <button className="modal-close-button" onClick={onClose}>&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="edit-form">
          <div className="form-group">
            <label htmlFor="name">Conference Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={errors.name ? 'error' : ''}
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
              rows="4"
            ></textarea>
            <div className="char-count">
              {formData.shortDescription.length}/500 characters
            </div>
            {errors.shortDescription && <span className="error-text">{errors.shortDescription}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="fullAgenda">Full Agenda *</label>
            <textarea
              id="fullAgenda"
              name="fullAgenda"
              value={formData.fullAgenda}
              onChange={handleInputChange}
              className={errors.fullAgenda ? 'error' : ''}
              rows="6"
            ></textarea>
            <div className="char-count">
              {formData.fullAgenda.length}/2000 characters
            </div>
            {errors.fullAgenda && <span className="error-text">{errors.fullAgenda}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="conferenceWebsiteLink">Conference Website Link *</label>
            <input
              type="url"
              id="conferenceWebsiteLink"
              name="conferenceWebsiteLink"
              value={formData.conferenceWebsiteLink}
              onChange={handleInputChange}
              className={errors.conferenceWebsiteLink ? 'error' : ''}
            />
            {errors.conferenceWebsiteLink && <span className="error-text">{errors.conferenceWebsiteLink}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="requiredBudget">Required Budget (EGP) *</label>
              <input
                type="number"
                id="requiredBudget"
                name="requiredBudget"
                value={formData.requiredBudget}
                onChange={handleInputChange}
                className={errors.requiredBudget ? 'error' : ''}
                min="0"
                step="0.01"
              />
              {errors.requiredBudget && <span className="error-text">{errors.requiredBudget}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="fundingSource">Funding Source *</label>
              <select
                id="fundingSource"
                name="fundingSource"
                value={formData.fundingSource}
                onChange={handleInputChange}
                className={errors.fundingSource ? 'error' : ''}
              >
                <option value="GUC">GUC</option>
                <option value="external">External</option>
              </select>
              {errors.fundingSource && <span className="error-text">{errors.fundingSource}</span>}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="extraRequiredResources">Extra Required Resources</label>
            <textarea
              id="extraRequiredResources"
              name="extraRequiredResources"
              value={formData.extraRequiredResources}
              onChange={handleInputChange}
              className={errors.extraRequiredResources ? 'error' : ''}
              rows="3"
            ></textarea>
            <div className="char-count">
              {formData.extraRequiredResources.length}/1000 characters
            </div>
            {errors.extraRequiredResources && <span className="error-text">{errors.extraRequiredResources}</span>}
          </div>

          {errors.submit && <span className="error-text">{errors.submit}</span>}

          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Updating...' : 'Update Conference'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditConferenceModal;
