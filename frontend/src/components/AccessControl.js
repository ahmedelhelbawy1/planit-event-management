import React, { useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './AccessControl.css';

const AccessControl = () => {
  const [workshops, setWorkshops] = useState([]);
  const [trips, setTrips] = useState([]);
  const [bazaars, setBazaars] = useState([]);
  const [conferences, setConferences] = useState([]);
  const [gymSessions, setGymSessions] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [selectedConference, setSelectedConference] = useState(null);
  const [selectedGymSession, setSelectedGymSession] = useState(null);
  const [activeTab, setActiveTab] = useState('workshops');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  const userTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];

  useEffect(() => {
    loadWorkshops();
    loadTrips();
    loadBazaars();
    loadConferences();
    loadGymSessions();
  }, []);

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getWorkshops(token);
      setWorkshops(response.data.workshops || []);
    } catch (error) {
      setError('Failed to load workshops');
      console.error('Error loading workshops:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTrips = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getTrips(token);
      setTrips(response.data.trips || []);
    } catch (error) {
      setError('Failed to load trips');
      console.error('Error loading trips:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBazaars = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getBazaars(token);
      setBazaars(response.data.bazaars || []);
    } catch (error) {
      setError('Failed to load bazaars');
      console.error('Error loading bazaars:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConferences = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getConferences(token);
      setConferences(response.data.conferences || []);
    } catch (error) {
      setError('Failed to load conferences');
      console.error('Error loading conferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGymSessions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getGymSessions(token);
      setGymSessions(response.data.gymSessions || []);
    } catch (error) {
      setError('Failed to load gym sessions');
      console.error('Error loading gym sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccessControlChange = async (eventId, accessControl, eventType) => {
    try {
      setUpdating(true);
      const token = localStorage.getItem('token');
      
      if (eventType === 'workshop') {
        await eventAPI.updateWorkshopAccessControl(eventId, accessControl, token);
        
        // Update local state
        setWorkshops(prev => prev.map(workshop => 
          workshop._id === eventId 
            ? { ...workshop, accessControl }
            : workshop
        ));
        
        if (selectedWorkshop && selectedWorkshop._id === eventId) {
          setSelectedWorkshop({ ...selectedWorkshop, accessControl });
        }
      } else if (eventType === 'trip') {
        await eventAPI.updateTripAccessControl(eventId, accessControl, token);
        
        // Update local state
        setTrips(prev => prev.map(trip => 
          trip._id === eventId 
            ? { ...trip, accessControl }
            : trip
        ));
        
        if (selectedTrip && selectedTrip._id === eventId) {
          setSelectedTrip({ ...selectedTrip, accessControl });
        }
      } else if (eventType === 'bazaar') {
        await eventAPI.updateBazaarAccessControl(eventId, accessControl, token);
        
        // Update local state
        setBazaars(prev => prev.map(bazaar => 
          bazaar._id === eventId 
            ? { ...bazaar, accessControl }
            : bazaar
        ));
        
        if (selectedBazaar && selectedBazaar._id === eventId) {
          setSelectedBazaar({ ...selectedBazaar, accessControl });
        }
      } else if (eventType === 'conference') {
        await eventAPI.updateConferenceAccessControl(eventId, accessControl, token);
        
        // Update local state
        setConferences(prev => prev.map(conference => 
          conference._id === eventId 
            ? { ...conference, accessControl }
            : conference
        ));
        
        if (selectedConference && selectedConference._id === eventId) {
          setSelectedConference({ ...selectedConference, accessControl });
        }
      } else if (eventType === 'gymSession') {
        await eventAPI.updateGymSessionAccessControl(eventId, accessControl, token);
        
        // Update local state
        setGymSessions(prev => prev.map(gymSession => 
          gymSession._id === eventId 
            ? { ...gymSession, accessControl }
            : gymSession
        ));
        
        if (selectedGymSession && selectedGymSession._id === eventId) {
          setSelectedGymSession({ ...selectedGymSession, accessControl });
        }
      }
      
      alert('Access control updated successfully!');
    } catch (error) {
      console.error('Error updating access control:', error);
      alert(error.message || 'Failed to update access control');
    } finally {
      setUpdating(false);
    }
  };

  const getAccessStatusText = (event) => {
    if (!event.accessControl?.isRestricted) {
      return 'Open to all users';
    }
    
    const allowedTypes = event.accessControl?.allowedUserTypes || [];
    if (allowedTypes.length === 0) {
      return 'Restricted (no users allowed)';
    }
    
    return `Restricted to: ${allowedTypes.join(', ')}`;
  };

  const getAccessStatusColor = (event) => {
    if (!event.accessControl?.isRestricted) {
      return '#28a745'; // Green
    }
    
    const allowedTypes = event.accessControl?.allowedUserTypes || [];
    if (allowedTypes.length === 0) {
      return '#dc3545'; // Red
    }
    
    return '#ffc107'; // Yellow
  };

  if (loading) {
    return (
      <div className="access-control">
        <h2>Event Access Control</h2>
        <div className="loading">Loading workshops...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="access-control">
        <h2>Event Access Control</h2>
        <div className="error">{error}</div>
        <button onClick={() => { loadWorkshops(); loadTrips(); }} className="retry-button">Retry</button>
      </div>
    );
  }

  return (
    <div className="access-control">
      <div className="access-control-header">
        <h2>Event Access Control</h2>
        <p>Manage who can register for workshops and events</p>
      </div>

      <div className="access-control-content">
        {/* Event Type Tabs */}
        <div className="event-type-tabs">
          <button 
            className={`tab-button ${activeTab === 'workshops' ? 'active' : ''}`}
            onClick={() => setActiveTab('workshops')}
          >
            Workshops ({workshops.length})
          </button>
          <button 
            className={`tab-button ${activeTab === 'trips' ? 'active' : ''}`}
            onClick={() => setActiveTab('trips')}
          >
            Trips ({trips.length})
          </button>
          <button 
            className={`tab-button ${activeTab === 'bazaars' ? 'active' : ''}`}
            onClick={() => setActiveTab('bazaars')}
          >
            Bazaars ({bazaars.length})
          </button>
          <button 
            className={`tab-button ${activeTab === 'conferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('conferences')}
          >
            Conferences ({conferences.length})
          </button>
          <button 
            className={`tab-button ${activeTab === 'gymSessions' ? 'active' : ''}`}
            onClick={() => setActiveTab('gymSessions')}
          >
            Gym Sessions ({gymSessions.length})
          </button>
        </div>

        {/* Workshop List */}
        {activeTab === 'workshops' && (
          <div className="workshop-list">
            <h3>All Workshops</h3>
            {workshops.map((workshop) => (
              <div 
                key={workshop._id} 
                className={`workshop-item ${selectedWorkshop?._id === workshop._id ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedWorkshop(workshop);
                  setSelectedTrip(null);
                }}
              >
                <h4>{workshop.name}</h4>
                <p><strong>Status:</strong> {workshop.status}</p>
                <p><strong>Created by:</strong> {workshop.createdBy?.firstName} {workshop.createdBy?.lastName}</p>
                <div className="access-status" style={{ color: getAccessStatusColor(workshop) }}>
                  <span className="status-indicator">●</span>
                  {getAccessStatusText(workshop)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Trip List */}
        {activeTab === 'trips' && (
          <div className="trip-list">
            <h3>All Trips</h3>
            {trips.map((trip) => (
              <div 
                key={trip._id} 
                className={`trip-item ${selectedTrip?._id === trip._id ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedTrip(trip);
                  setSelectedWorkshop(null);
                }}
              >
                <h4>{trip.name}</h4>
                <p><strong>Location:</strong> {trip.location}</p>
                <p><strong>Created by:</strong> {trip.createdBy?.firstName} {trip.createdBy?.lastName}</p>
                <div className="access-status" style={{ color: getAccessStatusColor(trip) }}>
                  <span className="status-indicator">●</span>
                  {getAccessStatusText(trip)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Workshop Details */}
        {selectedWorkshop && (
          <div className="workshop-details">
            <div className="selected-workshop-header">
              <h3>{selectedWorkshop.name}</h3>
              <p>Manage access control for this workshop</p>
            </div>
            
            <div className="access-control-form">
              <h4>Access Control Settings</h4>
              
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedWorkshop.accessControl?.isRestricted || false}
                    onChange={(e) => {
                      const isRestricted = e.target.checked;
                      const newAccessControl = {
                        isRestricted,
                        allowedUserTypes: isRestricted ? selectedWorkshop.accessControl?.allowedUserTypes || [] : []
                      };
                      handleAccessControlChange(selectedWorkshop._id, newAccessControl, 'workshop');
                    }}
                    disabled={updating}
                  />
                  Restrict registration to specific user types
                </label>
              </div>
              
              {selectedWorkshop.accessControl?.isRestricted && (
                <div className="form-group">
                  <label>Allowed User Types:</label>
                  <div className="user-types-checkboxes">
                    {userTypes.map(userType => (
                      <label key={userType} className="user-type-label">
                        <input
                          type="checkbox"
                          checked={selectedWorkshop.accessControl?.allowedUserTypes?.includes(userType) || false}
                          onChange={(e) => {
                            const allowedUserTypes = e.target.checked
                              ? [...(selectedWorkshop.accessControl?.allowedUserTypes || []), userType]
                              : selectedWorkshop.accessControl.allowedUserTypes.filter(type => type !== userType);
                            const newAccessControl = {
                              isRestricted: true,
                              allowedUserTypes
                            };
                            handleAccessControlChange(selectedWorkshop._id, newAccessControl, 'workshop');
                          }}
                          disabled={updating}
                        />
                        <span className="checkmark"></span>
                        {userType}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="access-preview">
                <h5>Preview:</h5>
                <p>{getAccessStatusText(selectedWorkshop)}</p>
              </div>
              
              {/* Workshop Details */}
              <div className="workshop-details-info">
                <h4>Workshop Details:</h4>
                <p><strong>Capacity:</strong> {selectedWorkshop.capacity}</p>
                <p><strong>Registered:</strong> {selectedWorkshop.registrations?.length || 0}</p>
                <p><strong>Location:</strong> {selectedWorkshop.location}</p>
                <p><strong>Start Date:</strong> {new Date(selectedWorkshop.startDateTime).toLocaleDateString()}</p>
                <p><strong>End Date:</strong> {new Date(selectedWorkshop.endDateTime).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        )}

        {/* Trip Details */}
        {selectedTrip && (
          <div className="trip-details">
            <div className="selected-trip-header">
              <h3>{selectedTrip.name}</h3>
              <p>Manage access control for this trip</p>
            </div>
            
            <div className="access-control-form">
              <h4>Access Control Settings</h4>
              
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedTrip.accessControl?.isRestricted || false}
                    onChange={(e) => {
                      const isRestricted = e.target.checked;
                      const newAccessControl = {
                        isRestricted,
                        allowedUserTypes: isRestricted ? selectedTrip.accessControl?.allowedUserTypes || [] : []
                      };
                      handleAccessControlChange(selectedTrip._id, newAccessControl, 'trip');
                    }}
                    disabled={updating}
                  />
                  Restrict registration to specific user types
                </label>
              </div>
              
              {selectedTrip.accessControl?.isRestricted && (
                <div className="form-group">
                  <label>Allowed User Types:</label>
                  <div className="user-types-checkboxes">
                    {userTypes.map(userType => (
                      <label key={userType} className="user-type-label">
                        <input
                          type="checkbox"
                          checked={selectedTrip.accessControl?.allowedUserTypes?.includes(userType) || false}
                          onChange={(e) => {
                            const allowedUserTypes = e.target.checked
                              ? [...(selectedTrip.accessControl?.allowedUserTypes || []), userType]
                              : selectedTrip.accessControl.allowedUserTypes.filter(type => type !== userType);
                            const newAccessControl = {
                              isRestricted: true,
                              allowedUserTypes
                            };
                            handleAccessControlChange(selectedTrip._id, newAccessControl, 'trip');
                          }}
                          disabled={updating}
                        />
                        <span className="checkmark"></span>
                        {userType}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="access-preview">
                <h5>Preview:</h5>
                <p>{getAccessStatusText(selectedTrip)}</p>
              </div>
              
              {/* Trip Details */}
              <div className="trip-details-info">
                <h4>Trip Details:</h4>
                <p><strong>Capacity:</strong> {selectedTrip.capacity}</p>
                <p><strong>Registered:</strong> {selectedTrip.registrations?.length || 0}</p>
                <p><strong>Location:</strong> {selectedTrip.location}</p>
                <p><strong>Start Date:</strong> {new Date(selectedTrip.startDateTime).toLocaleDateString()}</p>
                <p><strong>End Date:</strong> {new Date(selectedTrip.endDateTime).toLocaleDateString()}</p>
                <p><strong>Price:</strong> ${selectedTrip.price}</p>
              </div>
            </div>
          </div>
        )}

        {/* Bazaar List */}
        {activeTab === 'bazaars' && (
          <div className="bazaar-list">
            <h3>All Bazaars</h3>
            {bazaars.map((bazaar) => (
              <div 
                key={bazaar._id} 
                className={`bazaar-item ${selectedBazaar?._id === bazaar._id ? 'selected' : ''}`}
                onClick={() => setSelectedBazaar(bazaar)}
              >
                <h4>{bazaar.name}</h4>
                <p>{bazaar.description}</p>
                <div className="bazaar-meta">
                  <span>📅 {new Date(bazaar.dateTime).toLocaleDateString()}</span>
                  <span>📍 {bazaar.location}</span>
                  <span>📦 {bazaar.vendorApplications?.length || 0} applications</span>
                </div>
                <div className="access-status">
                  {bazaar.accessControl?.isRestricted ? '🔒 Restricted' : '🔓 Open'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bazaar Details */}
        {selectedBazaar && (
          <div className="bazaar-details">
            <div className="selected-bazaar-header">
              <h3>{selectedBazaar.name}</h3>
              <p>Manage access control for this bazaar</p>
            </div>
            
            <div className="access-control-form">
              <h4>Access Control Settings</h4>
              
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedBazaar.accessControl?.isRestricted || false}
                    onChange={(e) => {
                      const isRestricted = e.target.checked;
                      const newAccessControl = {
                        isRestricted,
                        allowedUserTypes: isRestricted ? selectedBazaar.accessControl?.allowedUserTypes || [] : []
                      };
                      handleAccessControlChange(selectedBazaar._id, newAccessControl, 'bazaar');
                    }}
                    disabled={updating}
                  />
                  Restrict registration to specific user types
                </label>
              </div>
              
              {selectedBazaar.accessControl?.isRestricted && (
                <div className="form-group">
                  <label>Allowed User Types:</label>
                  <div className="user-types-checkboxes">
                    {userTypes.map(userType => (
                      <label key={userType} className="user-type-label">
                        <input
                          type="checkbox"
                          checked={selectedBazaar.accessControl?.allowedUserTypes?.includes(userType) || false}
                          onChange={(e) => {
                            const allowedUserTypes = e.target.checked
                              ? [...(selectedBazaar.accessControl?.allowedUserTypes || []), userType]
                              : selectedBazaar.accessControl.allowedUserTypes.filter(type => type !== userType);
                            const newAccessControl = {
                              isRestricted: true,
                              allowedUserTypes
                            };
                            handleAccessControlChange(selectedBazaar._id, newAccessControl, 'bazaar');
                          }}
                          disabled={updating}
                        />
                        <span className="checkmark"></span>
                        {userType}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="access-preview">
                <h5>Preview:</h5>
                <p>{getAccessStatusText(selectedBazaar)}</p>
              </div>
              
              {/* Bazaar Details */}
              <div className="bazaar-details-info">
                <h4>Bazaar Details:</h4>
                <p><strong>Date:</strong> {new Date(selectedBazaar.dateTime).toLocaleDateString()}</p>
                <p><strong>Location:</strong> {selectedBazaar.location}</p>
                <p><strong>Applications:</strong> {selectedBazaar.vendorApplications?.length || 0}</p>
                <p><strong>Description:</strong> {selectedBazaar.description}</p>
              </div>
            </div>
          </div>
        )}

        {/* Conference List */}
        {activeTab === 'conferences' && (
          <div className="conference-list">
            <h3>All Conferences</h3>
            {conferences.map((conference) => (
              <div 
                key={conference._id} 
                className={`conference-item ${selectedConference?._id === conference._id ? 'selected' : ''}`}
                onClick={() => setSelectedConference(conference)}
              >
                <h4>{conference.name}</h4>
                <p>{conference.description}</p>
                <div className="conference-meta">
                  <span>📅 {new Date(conference.dateTime).toLocaleDateString()}</span>
                  <span>📍 {conference.location}</span>
                </div>
                <div className="access-status">
                  {conference.accessControl?.isRestricted ? '🔒 Restricted' : '🔓 Open'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Conference Details */}
        {selectedConference && (
          <div className="conference-details">
            <div className="selected-conference-header">
              <h3>{selectedConference.name}</h3>
              <p>Manage access control for this conference</p>
            </div>
            
            <div className="access-control-form">
              <h4>Access Control Settings</h4>
              
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedConference.accessControl?.isRestricted || false}
                    onChange={(e) => {
                      const isRestricted = e.target.checked;
                      const newAccessControl = {
                        isRestricted,
                        allowedUserTypes: isRestricted ? selectedConference.accessControl?.allowedUserTypes || [] : []
                      };
                      handleAccessControlChange(selectedConference._id, newAccessControl, 'conference');
                    }}
                    disabled={updating}
                  />
                  Restrict registration to specific user types
                </label>
              </div>
              
              {selectedConference.accessControl?.isRestricted && (
                <div className="form-group">
                  <label>Allowed User Types:</label>
                  <div className="user-types-checkboxes">
                    {userTypes.map(userType => (
                      <label key={userType} className="user-type-label">
                        <input
                          type="checkbox"
                          checked={selectedConference.accessControl?.allowedUserTypes?.includes(userType) || false}
                          onChange={(e) => {
                            const allowedUserTypes = e.target.checked
                              ? [...(selectedConference.accessControl?.allowedUserTypes || []), userType]
                              : selectedConference.accessControl.allowedUserTypes.filter(type => type !== userType);
                            const newAccessControl = {
                              isRestricted: true,
                              allowedUserTypes
                            };
                            handleAccessControlChange(selectedConference._id, newAccessControl, 'conference');
                          }}
                          disabled={updating}
                        />
                        <span className="checkmark"></span>
                        {userType}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="access-preview">
                <h5>Preview:</h5>
                <p>{getAccessStatusText(selectedConference)}</p>
              </div>
              
              {/* Conference Details */}
              <div className="conference-details-info">
                <h4>Conference Details:</h4>
                <p><strong>Date:</strong> {new Date(selectedConference.dateTime).toLocaleDateString()}</p>
                <p><strong>Location:</strong> {selectedConference.location}</p>
                <p><strong>Description:</strong> {selectedConference.description}</p>
              </div>
            </div>
          </div>
        )}

        {/* Gym Session List */}
        {activeTab === 'gymSessions' && (
          <div className="gym-session-list">
            <h3>All Gym Sessions</h3>
            {gymSessions.map((gymSession) => (
              <div 
                key={gymSession._id} 
                className={`gym-session-item ${selectedGymSession?._id === gymSession._id ? 'selected' : ''}`}
                onClick={() => setSelectedGymSession(gymSession)}
              >
                <h4>{gymSession.name}</h4>
                <div className="gym-session-meta">
                  <span>📅 {new Date(gymSession.date).toLocaleDateString()}</span>
                  <span>⏰ {gymSession.time}</span>
                  <span>⏱️ {gymSession.duration} minutes</span>
                  <span>👥 {gymSession.capacity} capacity</span>
                </div>
                <div className="access-status">
                  {gymSession.accessControl?.isRestricted ? '🔒 Restricted' : '🔓 Open'}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Gym Session Details */}
        {selectedGymSession && (
          <div className="gym-session-details">
            <div className="selected-gym-session-header">
              <h3>{selectedGymSession.name}</h3>
              <p>Manage access control for this gym session</p>
            </div>
            
            <div className="access-control-form">
              <h4>Access Control Settings</h4>
              
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedGymSession.accessControl?.isRestricted || false}
                    onChange={(e) => {
                      const isRestricted = e.target.checked;
                      const newAccessControl = {
                        isRestricted,
                        allowedUserTypes: isRestricted ? selectedGymSession.accessControl?.allowedUserTypes || [] : []
                      };
                      handleAccessControlChange(selectedGymSession._id, newAccessControl, 'gymSession');
                    }}
                    disabled={updating}
                  />
                  Restrict registration to specific user types
                </label>
              </div>
              
              {selectedGymSession.accessControl?.isRestricted && (
                <div className="form-group">
                  <label>Allowed User Types:</label>
                  <div className="user-types-checkboxes">
                    {userTypes.map(userType => (
                      <label key={userType} className="user-type-label">
                        <input
                          type="checkbox"
                          checked={selectedGymSession.accessControl?.allowedUserTypes?.includes(userType) || false}
                          onChange={(e) => {
                            const allowedUserTypes = e.target.checked
                              ? [...(selectedGymSession.accessControl?.allowedUserTypes || []), userType]
                              : selectedGymSession.accessControl.allowedUserTypes.filter(type => type !== userType);
                            const newAccessControl = {
                              isRestricted: true,
                              allowedUserTypes
                            };
                            handleAccessControlChange(selectedGymSession._id, newAccessControl, 'gymSession');
                          }}
                          disabled={updating}
                        />
                        <span className="checkmark"></span>
                        {userType}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="access-preview">
                <h5>Preview:</h5>
                <p>{getAccessStatusText(selectedGymSession)}</p>
              </div>
              
              {/* Gym Session Details */}
              <div className="gym-session-details-info">
                <h4>Gym Session Details:</h4>
                <p><strong>Date:</strong> {new Date(selectedGymSession.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> {selectedGymSession.time}</p>
                <p><strong>Duration:</strong> {selectedGymSession.duration} minutes</p>
                <p><strong>Capacity:</strong> {selectedGymSession.capacity}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {updating && (
        <div className="updating-overlay">
          <div className="updating-message">Updating access control...</div>
        </div>
      )}
    </div>
  );
};

export default AccessControl;
