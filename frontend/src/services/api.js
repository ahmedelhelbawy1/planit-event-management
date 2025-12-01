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

// Reports API functions
export const loyaltyProgramAPI = {
  // Apply to loyalty program (Vendor)
  applyToLoyaltyProgram: async (applicationData, token) => {
    try {
      const response = await api.post('/loyalty-program/apply', applicationData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get my loyalty status (Vendor)
  getMyLoyaltyStatus: async (token) => {
    try {
      const response = await api.get('/loyalty-program/my-status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Cancel loyalty program (Vendor)
  cancelLoyaltyProgram: async (token) => {
    try {
      const response = await api.post('/loyalty-program/cancel', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all loyalty partners (All Users)
  getLoyaltyPartners: async (token) => {
    try {
      const response = await api.get('/loyalty-program/partners', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get all applications (Admin/Events Office)
  getAllLoyaltyApplications: async (status, token) => {
    try {
      const params = status ? { status } : {};
      const response = await api.get('/loyalty-program/applications', {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Approve application (Admin/Events Office)
  approveLoyaltyApplication: async (id, token) => {
    try {
      const response = await api.put(`/loyalty-program/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Reject application (Admin/Events Office)
  rejectLoyaltyApplication: async (id, rejectionReason, token) => {
    try {
      const response = await api.put(`/loyalty-program/${id}/reject`, { rejectionReason }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export const reportsAPI = {
  // Get attendee report
  getAttendeeReport: async (filters, token) => {
    try {
      const params = new URLSearchParams();
      if (filters.eventName) params.append('eventName', filters.eventName);
      if (filters.eventType) params.append('eventType', filters.eventType);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      
      const response = await api.get(`/reports/attendees?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get sales report
  getSalesReport: async (filters, token) => {
    try {
      const params = new URLSearchParams();
      if (filters.eventType) params.append('eventType', filters.eventType);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      
      const response = await api.get(`/reports/sales?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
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

  registerForGymSession: async (id, token) => {
    try {
      const response = await api.post(`/events/gym-sessions/${id}/register`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  cancelGymSessionRegistration: async (id, token) => {
    try {
      const response = await api.post(`/events/gym-sessions/${id}/cancel-registration`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getMyGymRegistrations: async (token) => {
    try {
      const response = await api.get('/events/gym-sessions/my-registrations', {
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

  // Event Management functions (Events Office only)
  // Get all events for management
  getEventsForManagement: async (token) => {
    try {
      const response = await api.get('/events/management/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Export event registrations
  exportRegistrations: async (eventType, eventId, token) => {
    try {
      const response = await api.get(`/events/management/${eventType}/${eventId}/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Update event user restrictions
  updateEventRestrictions: async (eventType, eventId, userRestrictions, token) => {
    try {
      const response = await api.put(`/events/management/${eventType}/${eventId}/restrictions`, 
        { userRestrictions }, 
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Generate QR code for event
  generateQRCode: async (eventType, eventId, token) => {
    try {
      const response = await api.get(`/events/management/${eventType}/${eventId}/qr-code`, {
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
  },

  // Reserve a court slot
  reserveCourt: async (courtId, date, startTime, endTime, token) => {
    try {
      const response = await api.post('/courts/reserve', 
        { courtId, date, startTime, endTime },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get my reservations
  getMyReservations: async (token) => {
    try {
      const response = await api.get('/courts/reservations/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Cancel a reservation
  cancelReservation: async (reservationId, token) => {
    try {
      const response = await api.post(`/courts/reservations/${reservationId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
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

// Vendor Documents API functions
export const vendorApplicationAPI = {
  // Upload attendee ID for bazaar
  uploadBazaarAttendeeId: async (bazaarId, attendeeIndex, formData, token) => {
    try {
      const response = await axios.post(
        `http://localhost:4000/api/vendor/bazaar/${bazaarId}/attendee-id`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          },
          params: { attendeeIndex }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Upload attendee ID for booth
  uploadBoothAttendeeId: async (boothId, attendeeIndex, formData, token) => {
    try {
      const response = await axios.post(
        `http://localhost:4000/api/vendor/booth/${boothId}/attendee-id`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          },
          params: { attendeeIndex }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Pay bazaar participation fee
  payBazaarFee: async (bazaarId, token) => {
    try {
      const response = await api.post(
        `/vendor/bazaar/${bazaarId}/pay`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Verify bazaar payment
  verifyBazaarPayment: async (sessionId, token) => {
    try {
      const response = await api.get(
        `/vendor/bazaar/verify-payment/${sessionId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Pay booth participation fee
  payBoothFee: async (boothId, token) => {
    try {
      const response = await api.post(
        `/vendor/booth/${boothId}/pay`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Verify booth payment
  verifyBoothPayment: async (sessionId, token) => {
    try {
      const response = await api.get(
        `/vendor/booth/verify-payment/${sessionId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Cancel bazaar application
  cancelBazaarApplication: async (bazaarId, token) => {
    try {
      const response = await api.post(
        `/vendor/bazaar/${bazaarId}/cancel`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Cancel booth application
  cancelBoothApplication: async (boothId, token) => {
    try {
      const response = await api.post(
        `/vendor/booth/${boothId}/cancel`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export const vendorDocumentsAPI = {
  // Upload vendor documents (tax card and logo)
  uploadDocuments: async (formData, token) => {
    try {
      const response = await axios.post('http://localhost:4000/api/vendor-documents/upload', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get documents status
  getDocumentsStatus: async (token) => {
    try {
      const response = await api.get('/vendor-documents/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get specific document (returns the file)
  getDocument: async (documentType, token) => {
    try {
      const response = await axios.get(`http://localhost:4000/api/vendor-documents/${documentType}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get document URL for preview
  getDocumentUrl: (documentType, token) => {
    return `http://localhost:4000/api/vendor-documents/${documentType}?token=${token}`;
  }
};

// Rating and Comment API functions
export const ratingCommentAPI = {
  // Rate an event
  rateEvent: async (eventType, eventId, rating, token) => {
    try {
      const response = await api.post(`/events/${eventType}/${eventId}/rate`, 
        { rating }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Comment on an event
  commentOnEvent: async (eventType, eventId, text, token) => {
    try {
      const response = await api.post(`/events/${eventType}/${eventId}/comment`, 
        { text }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Delete a comment (Admin only)
  deleteComment: async (eventType, eventId, commentId, token) => {
    try {
      const response = await api.delete(`/events/${eventType}/${eventId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Admin moderation API functions
export const moderationAPI = {
  // Block a user
  blockUser: async (userId, reason, token) => {
    try {
      const response = await api.post(`/auth/block/${userId}`, 
        { reason }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Unblock a user
  unblockUser: async (userId, token) => {
    try {
      const response = await api.post(`/auth/unblock/${userId}`, 
        {}, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Favorites API functions
export const favoritesAPI = {
  // Get all favorites
  getFavorites: async (token) => {
    try {
      const response = await api.get('/favorites', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Add to favorites
  addToFavorites: async (eventType, eventId, token) => {
    try {
      const response = await api.post(`/favorites/${eventType}/${eventId}`, 
        {}, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Remove from favorites
  removeFromFavorites: async (eventType, eventId, token) => {
    try {
      const response = await api.delete(`/favorites/${eventType}/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Check if event is favorited
  checkFavorite: async (eventType, eventId, token) => {
    try {
      const response = await api.get(`/favorites/check/${eventType}/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Payment API functions
export const paymentAPI = {
  // Create Stripe checkout session
  createCheckoutSession: async (eventId, eventType, registrationData, token) => {
    try {
      const response = await api.post('/payments/create-checkout-session', 
        { eventId, eventType, registrationData }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Pay from wallet
  payFromWallet: async (eventId, eventType, registrationData, token) => {
    try {
      const response = await api.post('/payments/pay-from-wallet', 
        { eventId, eventType, registrationData }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Verify Stripe payment
  verifyPayment: async (sessionId, token) => {
    try {
      const response = await api.get(`/payments/verify-payment/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Cancel registration and refund
  cancelRegistration: async (eventId, eventType, token) => {
    try {
      const response = await api.post('/payments/cancel-registration', 
        { eventId, eventType }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get wallet details
  getWallet: async (token) => {
    try {
      const response = await api.get('/payments/wallet', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Add funds to wallet
  addFunds: async (amount, token) => {
    try {
      const response = await api.post('/payments/add-funds', 
        { amount }, 
        { headers: { Authorization: `Bearer ${token}` }}
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export const notificationAPI = {
  // Get notifications
  getNotifications: async (token, unreadOnly = false) => {
    try {
      const response = await api.get('/notifications', {
        params: { unreadOnly: unreadOnly ? 'true' : 'false' },
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId, token) => {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Mark all notifications as read
  markAllAsRead: async (token) => {
    try {
      const response = await api.put('/notifications/mark-all-read', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Delete notification
  deleteNotification: async (notificationId, token) => {
    try {
      const response = await api.delete(`/notifications/${notificationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export const workshopAPI = {
  // Get workshop participants (professors only)
  getParticipants: async (workshopId, token) => {
    try {
      const response = await api.get(`/events/workshops/${workshopId}/participants`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export const vendorDocumentManagementAPI = {
  // Get vendor documents list (Admin/Events Office)
  getVendorDocumentsList: async (vendorId, token) => {
    try {
      const response = await api.get(`/vendor-document-management/${vendorId}/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Download vendor document (Admin/Events Office)
  downloadVendorDocument: async (vendorId, documentType, token) => {
    try {
      const response = await api.get(`/vendor-document-management/${vendorId}/download/${documentType}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get bazaar attendee IDs (Admin/Events Office)
  getBazaarAttendeeIds: async (bazaarId, vendorId, token) => {
    try {
      const response = await api.get(`/vendor-document-management/bazaar/${bazaarId}/vendor/${vendorId}/attendee-ids`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Download bazaar attendee ID (Admin/Events Office)
  downloadBazaarAttendeeId: async (bazaarId, vendorId, attendeeIndex, token) => {
    try {
      const response = await api.get(`/vendor-document-management/bazaar/${bazaarId}/vendor/${vendorId}/attendee/${attendeeIndex}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get booth attendee IDs (Admin/Events Office)
  getBoothAttendeeIds: async (boothId, token) => {
    try {
      const response = await api.get(`/vendor-document-management/booth/${boothId}/attendee-ids`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Download booth attendee ID (Admin/Events Office)
  downloadBoothAttendeeId: async (boothId, attendeeIndex, token) => {
    try {
      const response = await api.get(`/vendor-document-management/booth/${boothId}/attendee/${attendeeIndex}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

// Vendor Poll API
export const vendorPollAPI = {
  // Get all polls (optionally filter by status)
  getPolls: async (status, token) => {
    try {
      const url = status ? `/vendor-polls?status=${status}` : '/vendor-polls';
      const response = await api.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get single poll
  getPoll: async (pollId, token) => {
    try {
      const response = await api.get(`/vendor-polls/${pollId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Create poll (Events Office)
  createPoll: async (pollData, token) => {
    try {
      const response = await api.post('/vendor-polls', pollData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Vote on poll (Student/Staff/TA/Professor)
  vote: async (pollId, vendorId, token) => {
    try {
      const response = await api.post(`/vendor-polls/${pollId}/vote`, 
        { vendorId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Close poll (Events Office)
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

  // Delete poll (Events Office)
  deletePoll: async (pollId, token) => {
    try {
      const response = await api.delete(`/vendor-polls/${pollId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Get verified vendors for poll creation (Events Office)
  getVerifiedVendors: async (token) => {
    try {
      const response = await api.get('/vendor-polls/vendors/verified', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default api;
