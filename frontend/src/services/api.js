import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: 'http://localhost:4000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// API service functions
export const authAPI = {
  // Get available user types
  getUserTypes: async () => {
    try {
      const response = await api.get('/auth/user-types');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Signup GUC user (Student, Staff, TeacherAssistant, Professor)
  signupGUCUser: async (userData) => {
    try {
      const response = await api.post('/auth/signup/guc', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Signup vendor
  signupVendor: async (vendorData) => {
    try {
      const response = await api.post('/auth/signup/vendor', vendorData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get user profile
  getUserProfile: async (userId) => {
    try {
      const response = await api.get(`/auth/profile/${userId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all users (for admin)
  getAllUsers: async (token) => {
    try {
      const response = await api.get('/auth/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Login
  login: async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Admin approve user
  approveUser: async (userId, userType, token) => {
    try {
      const response = await api.post(`/auth/approve/${userId}`, 
        { userType }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Admin reject user
  rejectUser: async (userId, token) => {
    try {
      const response = await api.post(`/auth/reject/${userId}`, 
        {}, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Admin delete user
  deleteUser: async (userId, token) => {
    try {
      const response = await api.delete(`/auth/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Admin create user
  createAdminUser: async (userData, token) => {
    try {
      const response = await api.post('/auth/create-admin', 
        userData, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Verify email
  verifyEmail: async (token) => {
    try {
      const response = await api.get(`/auth/verify-email/${token}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Health check
export const healthCheck = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

// Event API functions
export const eventAPI = {
  // Bazaar functions
  createBazaar: async (bazaarData, token) => {
    try {
      const response = await api.post('/events/bazaars', bazaarData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getBazaars: async (token) => {
    try {
      const response = await api.get('/events/bazaars', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateBazaar: async (id, bazaarData, token) => {
    try {
      const response = await api.put(`/events/bazaars/${id}`, bazaarData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteBazaar: async (id, token) => {
    try {
      const response = await api.delete(`/events/bazaars/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Trip functions
  createTrip: async (tripData, token) => {
    try {
      const response = await api.post('/events/trips', tripData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getTrips: async (token) => {
    try {
      const response = await api.get('/events/trips', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateTrip: async (id, tripData, token) => {
    try {
      const response = await api.put(`/events/trips/${id}`, tripData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteTrip: async (id, token) => {
    try {
      const response = await api.delete(`/events/trips/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Workshop functions
  createWorkshop: async (workshopData, token) => {
    try {
      const response = await api.post('/events/workshops', workshopData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getWorkshops: async (token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
      const response = await api.get('/events/workshops', config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateWorkshop: async (id, workshopData, token) => {
    try {
      const response = await api.put(`/events/workshops/${id}`, workshopData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteWorkshop: async (id, token) => {
    try {
      const response = await api.delete(`/events/workshops/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Workshop management functions for Events Office
  publishWorkshop: async (id, feedback, token) => {
    try {
      const response = await api.post(`/events/workshops/${id}/publish`, { feedback }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  rejectWorkshop: async (id, feedback, token) => {
    try {
      const response = await api.post(`/events/workshops/${id}/reject`, { feedback }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  requestWorkshopEdits: async (id, feedback, token) => {
    try {
      const response = await api.post(`/events/workshops/${id}/request-edits`, { feedback }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Conference functions
  createConference: async (conferenceData, token) => {
    try {
      const response = await api.post('/events/conferences', conferenceData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getConferences: async (token) => {
    try {
      const response = await api.get('/events/conferences', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateConference: async (id, conferenceData, token) => {
    try {
      const response = await api.put(`/events/conferences/${id}`, conferenceData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteConference: async (id, token) => {
    try {
      const response = await api.delete(`/events/conferences/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Gym Session functions
  createGymSession: async (gymSessionData, token) => {
    try {
      const response = await api.post('/events/gym-sessions', gymSessionData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getGymSessions: async (token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
      const response = await api.get('/events/gym-sessions', config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateGymSession: async (id, gymSessionData, token) => {
    try {
      const response = await api.put(`/events/gym-sessions/${id}`, gymSessionData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteGymSession: async (id, token) => {
    try {
      const response = await api.delete(`/events/gym-sessions/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all events
  getAllEvents: async (token) => {
    try {
      const response = await api.get('/events/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Registration functions
  registerForWorkshop: async (id, registrationData, token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await api.post(`/events/workshops/${id}/register`, registrationData, config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  registerForTrip: async (id, registrationData, token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await api.post(`/events/trips/${id}/register`, registrationData, config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  registerForConference: async (id, registrationData, token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await api.post(`/events/conferences/${id}/register`, registrationData, config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  registerForGymSession: async (id, registrationData, token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
      const response = await api.post(`/events/gym-sessions/${id}/register`, registrationData, config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getMyRegistrations: async (token) => {
    try {
      const response = await api.get('/events/my-registrations', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Vendor bazaar application functions
  applyToBazaar: async (id, applicationData, token) => {
    try {
      const response = await api.post(`/events/bazaars/${id}/apply`, applicationData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getMyBazaarApplications: async (token) => {
    try {
      const response = await api.get('/events/my-bazaar-applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getAllBazaarApplications: async (token) => {
    try {
      const response = await api.get('/events/bazaar-applications/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  acceptBazaarApplication: async (bazaarId, applicationId, token) => {
    try {
      const response = await api.post(`/events/bazaars/${bazaarId}/applications/${applicationId}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  rejectBazaarApplication: async (bazaarId, applicationId, token) => {
    try {
      const response = await api.post(`/events/bazaars/${bazaarId}/applications/${applicationId}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // ==================== Platform Booth Applications ====================
  
  // Apply for platform booth
  applyForPlatformBooth: async (applicationData, token) => {
    try {
      const response = await api.post('/events/platform-booths/apply', applicationData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get my platform booth applications
  getMyPlatformBoothApplications: async (token) => {
    try {
      const response = await api.get('/events/my-platform-booth-applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all platform booth applications (Events Office/Admin)
  getAllPlatformBoothApplications: async (token) => {
    try {
      const response = await api.get('/events/platform-booth-applications/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Accept platform booth application
  acceptPlatformBoothApplication: async (applicationId, token) => {
    try {
      const response = await api.post(`/events/platform-booth-applications/${applicationId}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Reject platform booth application
  rejectPlatformBoothApplication: async (applicationId, rejectionReason, token) => {
    try {
      const response = await api.post(`/events/platform-booth-applications/${applicationId}/reject`, { rejectionReason }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get accepted platform booths (public)
  getAcceptedPlatformBooths: async () => {
    try {
      const response = await api.get('/events/platform-booths/accepted');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // ==================== Certificate Functions ====================
  
  // Send workshop certificate to attendee
  sendWorkshopCertificate: async (workshopId, registrationId, token) => {
    try {
      const response = await api.post(`/events/workshops/${workshopId}/certificate/${registrationId}/send`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // ==================== Access Control Functions ====================
  
  // Update workshop access control (Events Office only)
  updateWorkshopAccessControl: async (workshopId, accessControl, token) => {
    try {
      const response = await api.put(`/events/workshops/${workshopId}/access-control`, accessControl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update trip access control (Events Office only)
  updateTripAccessControl: async (tripId, accessControl, token) => {
    try {
      const response = await api.put(`/events/trips/${tripId}/access-control`, accessControl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update bazaar access control (Events Office only)
  updateBazaarAccessControl: async (bazaarId, accessControl, token) => {
    try {
      const response = await api.put(`/events/bazaars/${bazaarId}/access-control`, accessControl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update conference access control (Events Office only)
  updateConferenceAccessControl: async (conferenceId, accessControl, token) => {
    try {
      const response = await api.put(`/events/conferences/${conferenceId}/access-control`, accessControl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update gym session access control (Events Office only)
  updateGymSessionAccessControl: async (gymSessionId, accessControl, token) => {
    try {
      const response = await api.put(`/events/gym-sessions/${gymSessionId}/access-control`, accessControl, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Court API functions
export const courtAPI = {
  // Get all courts with optional filtering
  getCourts: async (type = null, date = null) => {
    try {
      let url = '/courts';
      const params = [];
      
      if (type) params.push(`type=${type}`);
      if (date) params.push(`date=${date}`);
      
      if (params.length > 0) {
        url += '?' + params.join('&');
      }
      
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get court by ID
  getCourtById: async (courtId) => {
    try {
      const response = await api.get(`/courts/${courtId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Professor API functions
export const professorAPI = {
  getProfessors: async (token) => {
    try {
      const response = await api.get('/auth/professors', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default api;
