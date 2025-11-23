import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url} Token: ${config.headers.Authorization ? 'present' : 'missing'}`);
    console.log('Full request URL:', config.baseURL + config.url);
    console.log('Request config:', config);

    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.log('API Error:', error.response?.status, error.config?.url, error.response?.data);
    return Promise.reject(error);
  }
);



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
  ,
  // Resend verification email
  resendVerification: async (email) => {
    try {
      const response = await api.post('/auth/resend-verification', { email });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
  ,
  // Upload vendor documents (logo and tax card) - multipart/form-data
  uploadVendorDocs: async (formData, token) => {
    try {
      const response = await api.post('/auth/vendor/upload-docs', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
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

  getWorkshopParticipants: async (workshopId, token) => {
    try {
      const config = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
      const response = await api.get(`/events/workshops/${workshopId}/participants`, config);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  sendWorkshopCertificate: async (workshopId, registrationId, token) => {
    try {
      const response = await api.post(
        `/events/workshops/${workshopId}/registrations/${registrationId}/certificate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  getCertificateWorkshops: async (token) => {
    try {
      const response = await api.get('/events/workshops/certificates', {
        headers: { Authorization: `Bearer ${token}` }
      });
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
  cancelGymSession: async (id, token) => {
    try {
      const response = await api.post(`/events/gym-sessions/${id}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  reopenGymSession: async (id, token) => {
    try {
      const response = await api.post(`/events/gym-sessions/${id}/reopen`, {}, {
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

  // Favorites
  addFavorite: async (eventType, id, token) => {
    try {
      const response = await api.post(`/events/favorites/${eventType}/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  removeFavorite: async (eventType, id, token) => {
    try {
      const response = await api.delete(`/events/favorites/${eventType}/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getFavorites: async (token) => {
    try {
      const response = await api.get('/events/favorites', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Check favorite status for a specific event
  getFavoriteStatus: async (eventType, id, token) => {
    try {
      const response = await api.get(`/events/favorites/${eventType}/${id}/status`, {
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

  withdrawBazaarApplication: async (bazaarId, token) => {
    try {
      const response = await api.delete(`/events/bazaars/${bazaarId}/withdraw`, {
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
  uploadPlatformBoothAttendees: async (applicationId, formData, token) => {
    try {
      const response = await api.post(`/events/platform-booths/${applicationId}/attendees/upload`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  
  // Loyalty partners (GUC loyalty program)
  getLoyaltyPartners: async (token, page = 1, limit = 10, includeInactive = false) => {
    try {
      const params = { page, limit };
      if (includeInactive) params.includeInactive = true;
      const response = await api.get('/loyalty/partners', {
        headers: { Authorization: `Bearer ${token}` },
        params
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  createLoyaltyPartner: async (payload, token) => {
    try {
      const response = await api.post('/loyalty/partners', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateLoyaltyPartner: async (id, payload, token) => {
    try {
      const response = await api.put(`/loyalty/partners/${id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteLoyaltyPartner: async (id, token) => {
    try {
      const response = await api.delete(`/loyalty/partners/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  // Vendor apply for loyalty partnership
  applyForLoyalty: async (payload, token) => {
    try {
      const response = await api.post('/loyalty/apply', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  // Vendor: get my loyalty applications
  getMyLoyaltyApplications: async (token) => {
    try {
      const response = await api.get('/loyalty/my-applications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  // EventsOffice/Admin: list applications
  getLoyaltyApplications: async (status = 'pending', token) => {
    try {
      const params = { status };
      const response = await api.get('/loyalty/applications', {
        headers: { Authorization: `Bearer ${token}` },
        params
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  acceptLoyaltyApplication: async (id, token) => {
    try {
      const response = await api.post(`/loyalty/applications/${id}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
  rejectLoyaltyApplication: async (id, reason, token) => {
    try {
      const response = await api.post(`/loyalty/applications/${id}/reject`, { reason }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Access Control API methods
  updateWorkshopAccessControl: async (workshopId, accessControlData, token) => {
    try {
      const response = await api.put(`/events/workshops/${workshopId}/access-control`, accessControlData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateTripAccessControl: async (tripId, accessControlData, token) => {
    try {
      const response = await api.put(`/events/trips/${tripId}/access-control`, accessControlData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateBazaarAccessControl: async (bazaarId, accessControlData, token) => {
    try {
      const response = await api.put(`/events/bazaars/${bazaarId}/access-control`, accessControlData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateConferenceAccessControl: async (conferenceId, accessControlData, token) => {
    try {
      const response = await api.put(`/events/conferences/${conferenceId}/access-control`, accessControlData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateGymSessionAccessControl: async (gymSessionId, accessControlData, token) => {
    try {
      const response = await api.put(`/events/gym-sessions/${gymSessionId}/access-control`, accessControlData, {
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
  // Get all courts
  getCourts: async (type = null, date = null) => {
    try {
      const params = {};
      if (type) params.type = type;
      if (date) params.date = date;
      
      const response = await api.get('/courts', { params });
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

// Notifications API
export const notificationsAPI = {
  getNotifications: async (token) => {
    try {
      const response = await api.get('/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  markAsRead: async (notificationId, token) => {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Vendor Poll API
export const vendorPollAPI = {
  // Get active polls
  getActivePolls: async (token) => {
    try {
      const response = await api.get('/vendor-polls/active', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get poll by ID
  getPollById: async (pollId, token) => {
    try {
      const response = await api.get(`/vendor-polls/${pollId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Vote in poll
  voteInPoll: async (pollId, selectedApplicationId, token) => {
    try {
      const response = await api.post(`/vendor-polls/${pollId}/vote`, {
        selectedApplicationId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Create vendor poll (Events Office only)
  createVendorPoll: async (pollData, token) => {
    try {
      const response = await api.post('/vendor-polls', pollData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get poll results (Events Office only)
  getPollResults: async (pollId, token) => {
    try {
      const response = await api.get(`/vendor-polls/${pollId}/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Close poll (Events Office only)
  closePoll: async (pollId, token) => {
    try {
      const response = await api.post(`/vendor-polls/${pollId}/close`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all polls (Events Office only)
  getAllPolls: async (token) => {
    try {
      const response = await api.get('/vendor-polls/all/admin', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default api;
