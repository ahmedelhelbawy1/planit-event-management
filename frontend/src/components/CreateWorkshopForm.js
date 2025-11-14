import React, { useState, useEffect } from 'react';
import { eventAPI, professorAPI } from '../services/api';
import './CreateWorkshopForm.css';

const CreateWorkshopForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    location: 'GUC Cairo',
    startDateTime: '',
    endDateTime: '',
    shortDescription: '',
    fullAgenda: '',
    facultyResponsible: 'MET',
    professorsParticipating: [],
    requiredBudget: '',
    fundingSource: 'GUC',
    extraRequiredResources: '',
    capacity: '',
    registrationDeadline: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [professors, setProfessors] = useState([]);
  const [loadingProfessors, setLoadingProfessors] = useState(true);

  useEffect(() => {
    loadProfessors();
  }, []);

  const loadProfessors = async () => {
    try {
      setLoadingProfessors(true);
      const token = localStorage.getItem('token');
      const response = await professorAPI.getProfessors(token);
      setProfessors(response.data.professors);
    } catch (error) {
      console.error('Error loading professors:', error);
      setErrors({ professors: 'Failed to load professors' });
    } finally {
      setLoadingProfessors(false);
    }
  };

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

  const handleProfessorChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    setFormData(prev => ({
      ...prev,
      professorsParticipating: selectedOptions
    }));
    // Clear error when user makes selection
    if (errors.professorsParticipating) {
      setErrors(prev => ({
        ...prev,
        professorsParticipating: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Workshop name is required';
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

    if (!formData.requiredBudget || formData.requiredBudget < 0) {
      newErrors.requiredBudget = 'Required budget must be 0 or greater';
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
      const workshopData = {
        ...formData,
        requiredBudget: parseFloat(formData.requiredBudget),
        capacity: parseInt(formData.capacity),
        professorsParticipating: formData.professorsParticipating
      };
      
      await eventAPI.createWorkshop(workshopData, token);
      
      // Reset form
      setFormData({
        name: '',
        location: 'GUC Cairo',
        startDateTime: '',
        endDateTime: '',
        shortDescription: '',
        fullAgenda: '',
        facultyResponsible: 'MET',
        professorsParticipating: [],
        requiredBudget: '',
        fundingSource: 'GUC',
        extraRequiredResources: '',
        capacity: '',
        registrationDeadline: ''
      });

      onSuccess('Workshop created successfully!');
    } catch (error) {
      const errorMessage = error.message || 'Failed to create workshop. Please try again.';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-workshop-form">
      <h2>Create New Workshop</h2>
      <p className="form-description">
        Create a new workshop with detailed information including agenda, faculty, and budget requirements.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Workshop Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            className={errors.name ? 'error' : ''}
            placeholder="Enter workshop name"
            required
          />
          {errors.name && <span className="error-text">{errors.name}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <select
              id="location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              className={errors.location ? 'error' : ''}
              required
            >
              <option value="GUC Cairo">GUC Cairo</option>
              <option value="GUC Berlin">GUC Berlin</option>
            </select>
            {errors.location && <span className="error-text">{errors.location}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="facultyResponsible">Faculty Responsible *</label>
            <select
              id="facultyResponsible"
              name="facultyResponsible"
              value={formData.facultyResponsible}
              onChange={handleInputChange}
              className={errors.facultyResponsible ? 'error' : ''}
              required
            >
              <option value="MET">MET</option>
              <option value="IET">IET</option>
              <option value="MACT">MACT</option>
              <option value="BWL">BWL</option>
              <option value="LAW">LAW</option>
              <option value="PHARM">PHARM</option>
              <option value="MED">MED</option>
              <option value="DENT">DENT</option>
              <option value="PHYSIO">PHYSIO</option>
              <option value="OTHER">OTHER</option>
            </select>
            {errors.facultyResponsible && <span className="error-text">{errors.facultyResponsible}</span>}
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
            placeholder="Enter a brief description of the workshop"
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
            placeholder="Enter the complete workshop agenda with timings and activities"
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
          <label htmlFor="professorsParticipating">Professors Participating</label>
          {loadingProfessors ? (
            <div className="loading-text">Loading professors...</div>
          ) : (
            <select
              id="professorsParticipating"
              name="professorsParticipating"
              value={formData.professorsParticipating}
              onChange={handleProfessorChange}
              className={errors.professorsParticipating ? 'error' : ''}
              multiple
              size="4"
            >
              {professors.length === 0 ? (
                <option disabled>No professors available</option>
              ) : (
                professors.map((professor) => (
                  <option key={professor._id} value={professor._id}>
                    {professor.firstName} {professor.lastName} ({professor.username})
                  </option>
                ))
              )}
            </select>
          )}
          <small className="help-text">Hold Ctrl/Cmd to select multiple professors</small>
          {errors.professorsParticipating && <span className="error-text">{errors.professorsParticipating}</span>}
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
          {loading ? 'Creating Workshop...' : 'Create Workshop'}
        </button>
      </form>
    </div>
  );
};

export default CreateWorkshopForm;
