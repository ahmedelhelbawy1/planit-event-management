import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import './CreateConferenceForm.css';

const CreateConferenceForm = ({ onSuccess, onError }) => {
  const [formData, setFormData] = useState({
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
      newErrors.name = 'Conference name is required';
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

    if (!formData.fullAgenda.trim()) {
      newErrors.fullAgenda = 'Full agenda is required';
    } else if (formData.fullAgenda.length > 2000) {
      newErrors.fullAgenda = 'Agenda must be 2000 characters or less';
    }

    if (!formData.conferenceWebsiteLink.trim()) {
      newErrors.conferenceWebsiteLink = 'Conference website link is required';
    } else if (!/^https?:\/\/.+/.test(formData.conferenceWebsiteLink)) {
      newErrors.conferenceWebsiteLink = 'Website link must start with http:// or https://';
    }

    if (!formData.requiredBudget || formData.requiredBudget < 0) {
      newErrors.requiredBudget = 'Required budget must be 0 or greater';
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
      const conferenceData = {
        ...formData,
        requiredBudget: parseFloat(formData.requiredBudget)
      };
      
      await eventAPI.createConference(conferenceData, token);
      
      // Reset form
      setFormData({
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

      onSuccess('Conference created successfully!');
    } catch (error) {
      const errorMessage = error.message || 'Failed to create conference. Please try again.';
      setErrors({ submit: errorMessage });
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="create-conference-form">
      <h3>Create New Conference</h3>
      
      <div className="form-group">
        <label htmlFor="name">Conference Name *</label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          className={errors.name ? 'error' : ''}
          placeholder="Enter conference name"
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
        <label htmlFor="shortDescription">Short Description *</label>
        <textarea
          id="shortDescription"
          name="shortDescription"
          value={formData.shortDescription}
          onChange={handleInputChange}
          className={errors.shortDescription ? 'error' : ''}
          placeholder="Enter a brief description of the conference"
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
        <label htmlFor="fullAgenda">Full Agenda *</label>
        <textarea
          id="fullAgenda"
          name="fullAgenda"
          value={formData.fullAgenda}
          onChange={handleInputChange}
          className={errors.fullAgenda ? 'error' : ''}
          placeholder="Enter the complete conference agenda with timings and activities"
          rows="6"
          maxLength="2000"
          required
        />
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
          placeholder="https://example.com"
          required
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
            placeholder="0.00"
            min="0"
            step="0.01"
            required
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
            required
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
          placeholder="List any additional resources needed (equipment, materials, etc.)"
          rows="3"
          maxLength="1000"
        />
        <div className="char-count">
          {formData.extraRequiredResources.length}/1000 characters
        </div>
        {errors.extraRequiredResources && <span className="error-text">{errors.extraRequiredResources}</span>}
      </div>

      {errors.submit && (
        <div className="error-message">
          {errors.submit}
        </div>
      )}

      <button type="submit" className="submit-button" disabled={loading}>
        {loading ? 'Creating...' : 'Create Conference'}
      </button>
    </form>
  );
};

export default CreateConferenceForm;
