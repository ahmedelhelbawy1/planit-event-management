import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import Conference from '../models/Conference.js';
import GymSession from '../models/GymSession.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';
import User from '../models/User.js';
import Joi from 'joi';
import { createNotification, notifyEventsOffice, notifyAllGUCUsers } from './notificationController.js';
import { calculateBazaarFee, calculateBoothFee } from './vendorApplicationController.js';
import { sendCommentWarningEmail, sendApplicationAcceptanceEmail, sendApplicationRejectionEmail, sendGymSessionCancellationEmail, sendGymSessionEditEmail } from '../services/emailService.js';

// Helper function to build filter query
const buildFilterQuery = (filters) => {
  const query = {};
  
  if (filters.name) {
    query.name = { $regex: filters.name, $options: 'i' };
  }
  
  if (filters.location) {
    query.location = { $regex: filters.location, $options: 'i' };
  }
  
  if (filters.date) {
    const startDate = new Date(filters.date);
    const endDate = new Date(filters.date);
    endDate.setDate(endDate.getDate() + 1);
    query.startDateTime = { $gte: startDate, $lt: endDate };
  }
  
  return query;
};

// Helper function to get sort options
const getSortOptions = (sortBy) => {
  const sortOptions = {};
  
  if (sortBy === 'date-asc') {
    sortOptions.startDateTime = 1;
  } else if (sortBy === 'date-desc') {
    sortOptions.startDateTime = -1;
  } else {
    sortOptions.createdAt = -1;
  }
  
  return sortOptions;
};

// Validation schemas
const bazaarSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  location: Joi.string().min(1).max(200).required(),
  shortDescription: Joi.string().min(1).max(500).required(),
  registrationDeadline: Joi.date().required(),
  userRestrictions: Joi.array().items(Joi.string().valid('Student', 'Staff', 'TeacherAssistant', 'Professor')).default([])
});

const tripSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  location: Joi.string().min(1).max(200).required(),
  price: Joi.number().min(0).required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  shortDescription: Joi.string().min(1).max(500).required(),
  capacity: Joi.number().min(1).required(),
  registrationDeadline: Joi.date().required(),
  userRestrictions: Joi.array().items(Joi.string().valid('Student', 'Staff', 'TeacherAssistant', 'Professor')).default([])
});

const workshopSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  location: Joi.string().valid('GUC Cairo', 'GUC Berlin').required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  shortDescription: Joi.string().min(1).max(500).required(),
  fullAgenda: Joi.string().min(1).max(2000).required(),
  facultyResponsible: Joi.string().valid('MET', 'IET', 'MACT', 'BWL', 'LAW', 'PHARM', 'MED', 'DENT', 'PHYSIO', 'OTHER').required(),
  professorsParticipating: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).default([]),
  requiredBudget: Joi.number().min(0).required(),
  fundingSource: Joi.string().valid('external', 'GUC').required(),
  extraRequiredResources: Joi.string().max(1000).default(''),
  capacity: Joi.number().min(1).required(),
  registrationDeadline: Joi.date().required(),
  userRestrictions: Joi.array().items(Joi.string().valid('Student', 'Staff', 'TeacherAssistant', 'Professor')).default([])
});

const conferenceSchema = Joi.object({
  name: Joi.string().min(3).max(100).required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  shortDescription: Joi.string().min(10).max(500).required(),
  fullAgenda: Joi.string().min(10).max(2000).required(),
  conferenceWebsiteLink: Joi.string().uri().required(),
  requiredBudget: Joi.number().min(0).required(),
  fundingSource: Joi.string().valid('external', 'GUC').required(),
  extraRequiredResources: Joi.string().max(1000).default('')
});

const gymSessionSchema = Joi.object({
  date: Joi.date().required(),
  time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
  duration: Joi.number().min(15).max(180).required(),
  type: Joi.string().valid('yoga', 'pilates', 'aerobics', 'Zumba', 'cross circuit', 'kick-boxing').required(),
  maxParticipants: Joi.number().min(1).max(50).required(),
  userRestrictions: Joi.array().items(Joi.string().valid('Student', 'Staff', 'TeacherAssistant', 'Professor')).default([])
});

// Bazaar CRUD operations
export const createBazaar = async (req, res) => {
  try {
    const { error, value } = bazaarSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const bazaar = new Bazaar({
      ...value,
      createdBy: req.user.id
    });

    await bazaar.save();

    // Notify all GUC users about the new bazaar
    await notifyAllGUCUsers(
      'new_event',
      'New Bazaar Available! 🏪',
      `A new bazaar "${value.name}" has been created! Check it out at ${value.location} on ${new Date(value.startDateTime).toLocaleDateString()}.`,
      {
        eventType: 'bazaar',
        eventId: bazaar._id
      }
    );

    res.status(201).json({
      success: true,
      message: 'Bazaar created successfully',
      data: { bazaar }
    });

  } catch (error) {
    console.error('Create bazaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getBazaars = async (req, res) => {
  try {
    const { name, location, date, sortBy } = req.query;
    
    // Build filter query
    const filterQuery = buildFilterQuery({ name, location, date });
    const sortOptions = getSortOptions(sortBy);

    const bazaars = await Bazaar.find(filterQuery)
      .populate({
        path: 'vendorApplications.vendor',
        select: 'username firstName lastName email companyName'
      })
      .populate({
        path: 'ratings.user',
        select: 'username firstName lastName'
      })
      .populate({
        path: 'comments.user',
        select: 'username firstName lastName'
      })
      .sort(sortOptions);

    // For each bazaar, filter to only show accepted vendor applications
    const bazaarsWithAcceptedVendors = bazaars.map(bazaar => {
      const bazaarObj = bazaar.toObject();
      bazaarObj.vendorApplications = bazaarObj.vendorApplications.filter(
        app => app.status === 'accepted'
      );
      // Add average rating
      bazaarObj.averageRating = bazaar.getAverageRating();
      // Filter out deleted comments
      bazaarObj.comments = bazaarObj.comments.filter(c => !c.isDeleted);
      return bazaarObj;
    });

    res.json({
      success: true,
      data: { bazaars: bazaarsWithAcceptedVendors }
    });

  } catch (error) {
    console.error('Get bazaars error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Trip CRUD operations
export const createTrip = async (req, res) => {
  try {
    const { error, value } = tripSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const trip = new Trip({
      ...value,
      createdBy: req.user.id
    });

    await trip.save();

    // Notify all GUC users about the new trip
    await notifyAllGUCUsers(
      'new_event',
      'New Trip Available! ✈️',
      `A new trip to "${value.location}" has been announced! Starting ${new Date(value.startDateTime).toLocaleDateString()}. Price: ${value.price} EGP.`,
      {
        eventType: 'trip',
        eventId: trip._id
      }
    );

    res.status(201).json({
      success: true,
      message: 'Trip created successfully',
      data: { trip }
    });

  } catch (error) {
    console.error('Create trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getTrips = async (req, res) => {
  try {
    const { name, location, date, sortBy } = req.query;
    
    // Build filter query
    const filterQuery = buildFilterQuery({ name, location, date });
    const sortOptions = getSortOptions(sortBy);

    const trips = await Trip.find(filterQuery)
      .populate({
        path: 'ratings.user',
        select: 'username firstName lastName'
      })
      .populate({
        path: 'comments.user',
        select: 'username firstName lastName'
      })
      .sort(sortOptions);

    // Add average rating and filter comments
    const tripsWithRatings = trips.map(trip => {
      const tripObj = trip.toObject();
      tripObj.averageRating = trip.getAverageRating();
      tripObj.comments = tripObj.comments.filter(c => !c.isDeleted);
      return tripObj;
    });

    res.json({
      success: true,
      data: { trips: tripsWithRatings }
    });

  } catch (error) {
    console.error('Get trips error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Workshop CRUD operations
export const createWorkshop = async (req, res) => {
  try {
    // Only professors can create workshops
    if (req.user.userType !== 'Professor') {
      return res.status(403).json({
        success: false,
        message: 'Only professors can create workshops'
      });
    }

    const { error, value } = workshopSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const workshop = new Workshop({
      ...value,
      createdBy: req.user.id,
      status: 'pending' // Workshops start as pending until reviewed by events office
    });

    await workshop.save();

    // Notify all Events Office users about the new workshop request
    await notifyEventsOffice(
      'workshop_request',
      'New Workshop Request',
      `Professor ${req.user.firstName} ${req.user.lastName} has submitted a new workshop: "${value.name}" for review.`,
      { workshopId: workshop._id }
    );

    res.status(201).json({
      success: true,
      message: 'Workshop created successfully and submitted for review',
      data: { workshop }
    });

  } catch (error) {
    console.error('Create workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getWorkshops = async (req, res) => {
  try {
    const { name, location, date, sortBy, professorName } = req.query;
    
    // Public users see only published workshops
    // Professors see their own workshops (all statuses)
    // Events office sees all workshops
    
    let query = {};
    
    // If no user or regular user, show only published workshops
    if (!req.user) {
      query.status = 'published';
    } else if (req.user.userType === 'Professor') {
      // Professors see their own workshops
      query.createdBy = req.user.id;
    } else if (req.user.userType === 'EventsOffice') {
      // Events office sees all workshops
      query = {};
    } else {
      // Other users see only published workshops
      query.status = 'published';
    }

    // Apply filters
    const filterQuery = buildFilterQuery({ name, location, date });
    Object.assign(query, filterQuery);
    
    const sortOptions = getSortOptions(sortBy);

    let workshops = await Workshop.find(query)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName')
      .populate({
        path: 'ratings.user',
        select: 'username firstName lastName'
      })
      .populate({
        path: 'comments.user',
        select: 'username firstName lastName'
      })
      .sort(sortOptions);

    // Filter by professor name if specified
    if (professorName) {
      workshops = workshops.filter(workshop => {
        const creatorMatch = workshop.createdBy && 
          `${workshop.createdBy.firstName} ${workshop.createdBy.lastName}`.toLowerCase().includes(professorName.toLowerCase());
        
        const participantsMatch = workshop.professorsParticipating.some(prof =>
          `${prof.firstName} ${prof.lastName}`.toLowerCase().includes(professorName.toLowerCase())
        );
        
        return creatorMatch || participantsMatch;
      });
    }

    // Add average rating and filter comments
    const workshopsWithRatings = workshops.map(workshop => {
      const workshopObj = workshop.toObject ? workshop.toObject() : workshop;
      workshopObj.averageRating = workshop.getAverageRating ? workshop.getAverageRating() : '0';
      workshopObj.comments = workshopObj.comments.filter(c => !c.isDeleted);
      return workshopObj;
    });

    res.json({
      success: true,
      data: { workshops: workshopsWithRatings }
    });

  } catch (error) {
    console.error('Get workshops error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all events for the events office
export const getAllEvents = async (req, res) => {
  try {
    const [bazaarsRaw, trips, workshops, conferences, gymSessions] = await Promise.all([
      Bazaar.find({}).sort({ createdAt: -1 }),
      Trip.find({}).sort({ createdAt: -1 }),
      Workshop.find({})
        .populate('professorsParticipating', 'username firstName lastName email')
        .sort({ createdAt: -1 }),
      Conference.find({}).sort({ createdAt: -1 }),
      GymSession.find({}).sort({ createdAt: -1 })
    ]);

    // Populate vendor data for bazaars and filter to only show accepted applications
    const populatedBazaars = await Bazaar.populate(bazaarsRaw, {
      path: 'vendorApplications.vendor',
      select: 'username firstName lastName email companyName'
    });

    // Filter to only show accepted vendor applications
    const bazaars = populatedBazaars.map(bazaar => {
      const bazaarObj = bazaar.toObject();
      bazaarObj.vendorApplications = bazaarObj.vendorApplications.filter(
        app => app.status === 'accepted'
      );
      return bazaarObj;
    });

    res.json({
      success: true,
      data: { bazaars, trips, workshops, conferences, gymSessions }
    });

  } catch (error) {
    console.error('Get all events error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Conference CRUD operations
export const createConference = async (req, res) => {
  try {
    const { error, value } = conferenceSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const conference = new Conference({
      ...value,
      createdBy: req.user.id
    });

    await conference.save();

    // Notify all GUC users about the new conference
    await notifyAllGUCUsers(
      'new_event',
      'New Conference Announced! 🎤',
      `Join us for "${value.name}" conference starting ${new Date(value.startDateTime).toLocaleDateString()}!`,
      {
        eventType: 'conference',
        eventId: conference._id
      }
    );

    res.status(201).json({
      success: true,
      message: 'Conference created successfully',
      data: { conference }
    });

  } catch (error) {
    console.error('Create conference error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getConferences = async (req, res) => {
  try {
    const { name, location, date, sortBy, professorName } = req.query;
    
    // Build filter query
    const filterQuery = buildFilterQuery({ name, location, date });
    const sortOptions = getSortOptions(sortBy);

    let conferences = await Conference.find(filterQuery)
      .populate('createdBy', 'username firstName lastName email')
      .populate({
        path: 'ratings.user',
        select: 'username firstName lastName'
      })
      .populate({
        path: 'comments.user',
        select: 'username firstName lastName'
      })
      .sort(sortOptions);

    // Filter by professor name if specified
    if (professorName) {
      conferences = conferences.filter(conference => {
        return conference.createdBy &&
          `${conference.createdBy.firstName} ${conference.createdBy.lastName}`.toLowerCase().includes(professorName.toLowerCase());
      });
    }

    // Add average rating and filter comments
    const conferencesWithRatings = conferences.map(conference => {
      const conferenceObj = conference.toObject ? conference.toObject() : conference;
      conferenceObj.averageRating = conference.getAverageRating ? conference.getAverageRating() : '0';
      conferenceObj.comments = conferenceObj.comments.filter(c => !c.isDeleted);
      return conferenceObj;
    });

    res.json({
      success: true,
      data: { conferences: conferencesWithRatings }
    });

  } catch (error) {
    console.error('Get conferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const updateConference = async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = conferenceSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const conference = await Conference.findOne({ _id: id, createdBy: req.user.id });
    if (!conference) {
      return res.status(404).json({
        success: false,
        message: 'Conference not found'
      });
    }

    // Check if conference has started
    if (new Date() >= conference.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit conference that has already started'
      });
    }

    const updatedConference = await Conference.findByIdAndUpdate(
      id,
      value,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Conference updated successfully',
      data: { conference: updatedConference }
    });

  } catch (error) {
    console.error('Update conference error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Gym Session CRUD operations
export const createGymSession = async (req, res) => {
  try {
    const { error, value } = gymSessionSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const gymSession = new GymSession({
      ...value,
      createdBy: req.user.id
    });

    await gymSession.save();

    // Notify all GUC users about the new gym session
    await notifyAllGUCUsers(
      'new_event',
      'New Gym Session Available! 💪',
      `A new ${value.type} session has been scheduled for ${new Date(value.date).toLocaleDateString()} at ${value.time}. Join us!`,
      {
        eventType: 'gymsession',
        eventId: gymSession._id
      }
    );

    res.status(201).json({
      success: true,
      message: 'Gym session created successfully',
      data: { gymSession }
    });

  } catch (error) {
    console.error('Create gym session error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getGymSessions = async (req, res) => {
  try {
    const gymSessions = await GymSession.find({})
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { gymSessions }
    });

  } catch (error) {
    console.error('Get gym sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const updateGymSession = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, time, duration } = req.body;

    // Only allow editing date, time, and duration
    const allowedFields = { date, time, duration };
    
    // Validate the allowed fields
    const updateSchema = Joi.object({
      date: Joi.date().required(),
      time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
      duration: Joi.number().min(15).max(180).required()
    });

    const { error, value } = updateSchema.validate(allowedFields);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const gymSession = await GymSession.findById(id);
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    // Check if gym session is cancelled
    if (gymSession.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit cancelled gym session'
      });
    }

    // Check if gym session has started
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (new Date() >= startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit gym session that has already started'
      });
    }

    // Store old values for email notification
    const oldDate = new Date(gymSession.date);
    const oldTime = gymSession.time;
    const oldDuration = gymSession.duration;

    // Update only the allowed fields
    gymSession.date = value.date;
    gymSession.time = value.time;
    gymSession.duration = value.duration;
    await gymSession.save();

    // Send edit notification emails to all registered users
    if (gymSession.registeredUsers && gymSession.registeredUsers.length > 0) {
      const registeredUsers = await User.find({ 
        _id: { $in: gymSession.registeredUsers } 
      });
      
      for (const user of registeredUsers) {
        try {
          await sendGymSessionEditEmail(user, gymSession, oldDate, oldTime, oldDuration);
        } catch (emailError) {
          console.error(`Failed to send edit email to ${user.email}:`, emailError);
          // Continue sending to other users even if one fails
        }
      }
    }

    res.json({
      success: true,
      message: 'Gym session updated successfully',
      data: { gymSession }
    });

  } catch (error) {
    console.error('Update gym session error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update Bazaar
export const updateBazaar = async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = bazaarSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const bazaar = await Bazaar.findOne({ _id: id, createdBy: req.user.id });
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Check if bazaar has started
    if (new Date() >= bazaar.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit bazaar that has already started'
      });
    }

    const updatedBazaar = await Bazaar.findByIdAndUpdate(
      id,
      value,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Bazaar updated successfully',
      data: { bazaar: updatedBazaar }
    });

  } catch (error) {
    console.error('Update bazaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update Trip
export const updateTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = tripSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const trip = await Trip.findOne({ _id: id, createdBy: req.user.id });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Check if trip has started
    if (new Date() >= trip.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit trip that has already started'
      });
    }

    const updatedTrip = await Trip.findByIdAndUpdate(
      id,
      value,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Trip updated successfully',
      data: { trip: updatedTrip }
    });

  } catch (error) {
    console.error('Update trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update Workshop
export const updateWorkshop = async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = workshopSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const workshop = await Workshop.findOne({ _id: id, createdBy: req.user.id });
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    // Check if workshop has started
    if (new Date() >= workshop.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit workshop that has already started'
      });
    }

    // If workshop was in needs_edits status, reset to pending and clear feedback
    if (workshop.status === 'needs_edits') {
      value.status = 'pending';
      value.eventsOfficeFeedback = '';
      value.reviewedBy = null;
      value.reviewedAt = null;
    }

    const updatedWorkshop = await Workshop.findByIdAndUpdate(
      id,
      value,
      { new: true, runValidators: true }
    ).populate('professorsParticipating', 'username firstName lastName email');

    res.json({
      success: true,
      message: 'Workshop updated successfully',
      data: { workshop: updatedWorkshop }
    });

  } catch (error) {
    console.error('Update workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Workshop Management for Events Office
export const publishWorkshop = async (req, res) => {
  try {
    // Only events office can publish workshops
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can publish workshops'
      });
    }

    const { id } = req.params;
    const workshop = await Workshop.findById(id);
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    workshop.status = 'published';
    workshop.reviewedBy = req.user.id;
    workshop.reviewedAt = new Date();
    workshop.eventsOfficeFeedback = req.body.feedback || '';
    
    await workshop.save();

    // Notify the professor that their workshop was approved
    await createNotification(
      workshop.createdBy,
      'workshop_approved',
      'Workshop Approved! 🎉',
      `Your workshop "${workshop.name}" has been approved and is now published!${req.body.feedback ? ` Feedback: ${req.body.feedback}` : ''}`,
      { workshopId: workshop._id }
    );

    // Notify all GUC users about the newly published workshop
    await notifyAllGUCUsers(
      'new_event',
      'New Workshop Available! 🎓',
      `"${workshop.name}" workshop is now open for registration! Hosted at ${workshop.location} on ${new Date(workshop.startDateTime).toLocaleDateString()}.`,
      {
        eventType: 'workshop',
        eventId: workshop._id
      }
    );

    const updatedWorkshop = await Workshop.findById(id)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName');

    res.json({
      success: true,
      message: 'Workshop published successfully',
      data: { workshop: updatedWorkshop }
    });

  } catch (error) {
    console.error('Publish workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const rejectWorkshop = async (req, res) => {
  try {
    // Only events office can reject workshops
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can reject workshops'
      });
    }

    const { id } = req.params;
    const { feedback } = req.body;

    if (!feedback || !feedback.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    const workshop = await Workshop.findById(id);
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    workshop.status = 'rejected';
    workshop.reviewedBy = req.user.id;
    workshop.reviewedAt = new Date();
    workshop.eventsOfficeFeedback = feedback;
    
    await workshop.save();

    // Notify the professor that their workshop was rejected
    await createNotification(
      workshop.createdBy,
      'workshop_rejected',
      'Workshop Rejected',
      `Your workshop "${workshop.name}" has been rejected. Reason: ${feedback}`,
      { workshopId: workshop._id }
    );

    const updatedWorkshop = await Workshop.findById(id)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName');

    res.json({
      success: true,
      message: 'Workshop rejected',
      data: { workshop: updatedWorkshop }
    });

  } catch (error) {
    console.error('Reject workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const requestWorkshopEdits = async (req, res) => {
  try {
    // Only events office can request edits
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can request edits'
      });
    }

    const { id } = req.params;
    const { feedback } = req.body;

    if (!feedback || !feedback.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Edit request feedback is required'
      });
    }

    const workshop = await Workshop.findById(id);
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    workshop.status = 'needs_edits';
    workshop.reviewedBy = req.user.id;
    workshop.reviewedAt = new Date();
    workshop.eventsOfficeFeedback = feedback;
    
    await workshop.save();

    const updatedWorkshop = await Workshop.findById(id)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName');

    res.json({
      success: true,
      message: 'Edit request sent to professor',
      data: { workshop: updatedWorkshop }
    });

  } catch (error) {
    console.error('Request edits error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const deleteWorkshop = async (req, res) => {
  try {
    // Only professors can delete their own workshops
    if (req.user.userType !== 'Professor') {
      return res.status(403).json({
        success: false,
        message: 'Only professors can delete workshops'
      });
    }

    const { id } = req.params;
    const workshop = await Workshop.findOne({ _id: id, createdBy: req.user.id });
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found or you do not have permission to delete it'
      });
    }

    // Prevent deletion if workshop is published
    if (workshop.status === 'published') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a published workshop. Please contact Events Office.'
      });
    }

    // Prevent deletion if workshop has registered users
    if (workshop.registrations && workshop.registrations.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete workshop with ${workshop.registrations.length} registered user(s)`
      });
    }

    await Workshop.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Workshop deleted successfully'
    });

  } catch (error) {
    console.error('Delete workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete Bazaar (Events Office only)
export const deleteBazaar = async (req, res) => {
  try {
    const { id } = req.params;
    const bazaar = await Bazaar.findOne({ _id: id, createdBy: req.user.id });
    
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    await Bazaar.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Bazaar deleted successfully'
    });

  } catch (error) {
    console.error('Delete bazaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete Trip (Events Office only)
export const deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await Trip.findOne({ _id: id, createdBy: req.user.id });
    
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Prevent deletion if trip has registered users
    if (trip.registrations && trip.registrations.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete trip with ${trip.registrations.length} registered user(s)`
      });
    }

    await Trip.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Trip deleted successfully'
    });

  } catch (error) {
    console.error('Delete trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete Conference (Events Office only)
export const deleteConference = async (req, res) => {
  try {
    const { id } = req.params;
    const conference = await Conference.findOne({ _id: id, createdBy: req.user.id });
    
    if (!conference) {
      return res.status(404).json({
        success: false,
        message: 'Conference not found'
      });
    }

    await Conference.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Conference deleted successfully'
    });

  } catch (error) {
    console.error('Delete conference error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete Gym Session (Events Office only)
export const deleteGymSession = async (req, res) => {
  try {
    const { id } = req.params;
    const gymSession = await GymSession.findById(id);
    
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym Session not found'
      });
    }

    if (gymSession.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Gym session is already cancelled'
      });
    }

    // Mark as cancelled instead of deleting
    gymSession.status = 'cancelled';
    gymSession.cancelledAt = new Date();
    await gymSession.save();

    // Send cancellation notification emails to all registered users
    if (gymSession.registeredUsers && gymSession.registeredUsers.length > 0) {
      const registeredUsers = await User.find({ 
        _id: { $in: gymSession.registeredUsers } 
      });
      
      for (const user of registeredUsers) {
        try {
          await sendGymSessionCancellationEmail(user, gymSession);
        } catch (emailError) {
          console.error(`Failed to send cancellation email to ${user.email}:`, emailError);
          // Continue sending to other users even if one fails
        }
      }
    }

    res.json({
      success: true,
      message: 'Gym Session cancelled successfully',
      data: { gymSession }
    });

  } catch (error) {
    console.error('Cancel gym session error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Register for Gym Session
// @route   POST /api/events/gym-sessions/:id/register
// @access  Protected (Student/Staff/TA/Professor)
export const registerForGymSession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const gymSession = await GymSession.findById(id);
    
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    // Check if session is cancelled
    if (gymSession.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for cancelled gym session'
      });
    }

    // Treat 'scheduled' as 'active' for backward compatibility
    if (gymSession.status === 'scheduled') {
      gymSession.status = 'active';
    }

    // Check if session has already started
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (new Date() >= startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for gym session that has already started'
      });
    }

    // Check user restrictions
    if (gymSession.userRestrictions && gymSession.userRestrictions.length > 0) {
      if (!gymSession.userRestrictions.includes(req.user.userType)) {
        return res.status(403).json({
          success: false,
          message: `This gym session is restricted to: ${gymSession.userRestrictions.join(', ')}`
        });
      }
    }

    // Check if already registered
    if (gymSession.registeredUsers.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this gym session'
      });
    }

    // Check if session is full
    if (gymSession.registeredUsers.length >= gymSession.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Gym session is full'
      });
    }

    // Register user
    gymSession.registeredUsers.push(userId);
    await gymSession.save();

    res.json({
      success: true,
      message: 'Successfully registered for gym session',
      data: { gymSession }
    });

  } catch (error) {
    console.error('Register for gym session error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Cancel gym session registration
// @route   POST /api/events/gym-sessions/:id/cancel-registration
// @access  Protected (Student/Staff/TA/Professor)
export const cancelGymSessionRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const gymSession = await GymSession.findById(id);
    
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    // Check if user is registered
    if (!gymSession.registeredUsers.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You are not registered for this gym session'
      });
    }

    // Check if session has already started
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (new Date() >= startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel registration for gym session that has already started'
      });
    }

    // Remove user from registrations
    gymSession.registeredUsers = gymSession.registeredUsers.filter(
      user => user.toString() !== userId
    );
    await gymSession.save();

    res.json({
      success: true,
      message: 'Successfully cancelled gym session registration'
    });

  } catch (error) {
    console.error('Cancel gym session registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get my gym session registrations
// @route   GET /api/events/gym-sessions/my-registrations
// @access  Protected (Student/Staff/TA/Professor)
export const getMyGymRegistrations = async (req, res) => {
  try {
    const userId = req.user.id;

    const gymSessions = await GymSession.find({
      registeredUsers: userId,
      status: { $in: ['active', 'scheduled'] } // Include both active and scheduled sessions
    }).sort({ date: 1, time: 1 });

    // Separate into upcoming and past
    const now = new Date();
    const upcoming = [];
    const past = [];

    gymSessions.forEach(session => {
      const startDateTime = new Date(session.date);
      const [hours, minutes] = session.time.split(':');
      startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      if (startDateTime >= now) {
        upcoming.push(session);
      } else {
        past.push(session);
      }
    });

    res.json({
      success: true,
      data: {
        upcoming,
        past
      }
    });

  } catch (error) {
    console.error('Get my gym registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Register for Workshop
export const registerForWorkshop = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, studentStaffId } = req.body;

    // Validate required fields
    if (!name || !email || !studentStaffId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and student/staff ID are required'
      });
    }

    const workshop = await Workshop.findById(id);
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    // Check if workshop is published
    if (workshop.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'This workshop is not yet available for registration'
      });
    }

    // Check if registration deadline has passed
    if (new Date() >= workshop.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if workshop has already started
    if (new Date() >= workshop.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Workshop has already started'
      });
    }

    // Check if capacity is full
    if (workshop.registrations.length >= workshop.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Workshop is full'
      });
    }

    // Check if workshop requires payment (requiredBudget is the price attendees pay)
    const price = workshop.requiredBudget || 0;
    if (price > 0) {
      return res.status(400).json({
        success: false,
        message: `This workshop requires payment of ${price} EGP. Please use the payment system to register.`,
        requiresPayment: true,
        price: price
      });
    }

    // Check if user is already registered (by email or userId)
    const alreadyRegistered = workshop.registrations.some(
      reg => reg.email === email.toLowerCase() || 
             (req.user && reg.userId && reg.userId.toString() === req.user.id)
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this workshop'
      });
    }

    // Add registration (only for free workshops)
    workshop.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date(),
      paymentMethod: 'free',
      amountPaid: 0
    });

    await workshop.save();

    res.json({
      success: true,
      message: 'Successfully registered for workshop',
      data: { 
        workshop: {
          _id: workshop._id,
          name: workshop.name,
          registrationsCount: workshop.registrations.length,
          capacity: workshop.capacity
        }
      }
    });

  } catch (error) {
    console.error('Register for workshop error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Register for Trip
export const registerForTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, studentStaffId } = req.body;

    // Validate required fields
    if (!name || !email || !studentStaffId) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and student/staff ID are required'
      });
    }

    const trip = await Trip.findById(id);
    
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    // Check if registration deadline has passed
    if (new Date() >= trip.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if trip has already started
    if (new Date() >= trip.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Trip has already started'
      });
    }

    // Check if capacity is full
    if (trip.registrations.length >= trip.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Trip is full'
      });
    }

    // Check if trip requires payment (trips always have a price)
    const price = trip.price || 0;
    if (price > 0) {
      return res.status(400).json({
        success: false,
        message: `This trip requires payment of ${price} EGP. Please use the payment system to register.`,
        requiresPayment: true,
        price: price
      });
    }

    // Check if user is already registered (by email or userId)
    const alreadyRegistered = trip.registrations.some(
      reg => reg.email === email.toLowerCase() || 
             (req.user && reg.userId && reg.userId.toString() === req.user.id)
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this trip'
      });
    }

    // Add registration (only for free trips, if any)
    trip.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date(),
      paymentMethod: 'free',
      amountPaid: 0
    });

    await trip.save();

    res.json({
      success: true,
      message: 'Successfully registered for trip',
      data: { 
        trip: {
          _id: trip._id,
          name: trip.name,
          registrationsCount: trip.registrations.length,
          capacity: trip.capacity
        }
      }
    });

  } catch (error) {
    console.error('Register for trip error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get My Registrations
export const getMyRegistrations = async (req, res) => {
  try {
    const userId = req.user.id;
    const userEmail = req.user.email;

    // Find all workshops and trips where user is registered
    const workshops = await Workshop.find({
      'registrations.userId': userId,
      status: 'published'
    })
    .select('name location startDateTime endDateTime registrationDeadline shortDescription facultyResponsible registrations ratings comments')
    .populate('ratings.user', 'username firstName lastName')
    .populate('comments.user', 'username firstName lastName');

    const trips = await Trip.find({
      'registrations.userId': userId
    })
    .select('name location startDateTime endDateTime registrationDeadline shortDescription price registrations ratings comments')
    .populate('ratings.user', 'username firstName lastName')
    .populate('comments.user', 'username firstName lastName');

    // Categorize as upcoming or past
    const now = new Date();
    
    const upcomingWorkshops = workshops.filter(w => w.endDateTime >= now);
    const pastWorkshops = workshops.filter(w => w.endDateTime < now).map(workshop => {
      const workshopObj = workshop.toObject();
      workshopObj.averageRating = workshop.getAverageRating();
      // Filter out deleted comments
      workshopObj.comments = workshopObj.comments.filter(c => !c.isDeleted);
      return workshopObj;
    });
    
    const upcomingTrips = trips.filter(t => t.endDateTime >= now);
    const pastTrips = trips.filter(t => t.endDateTime < now).map(trip => {
      const tripObj = trip.toObject();
      tripObj.averageRating = trip.getAverageRating();
      // Filter out deleted comments
      tripObj.comments = tripObj.comments.filter(c => !c.isDeleted);
      return tripObj;
    });

    res.json({
      success: true,
      data: {
        upcoming: {
          workshops: upcomingWorkshops,
          trips: upcomingTrips
        },
        past: {
          workshops: pastWorkshops,
          trips: pastTrips
        }
      }
    });

  } catch (error) {
    console.error('Get my registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get participants for a workshop (Professors only - for workshops they created)
export const getWorkshopParticipants = async (req, res) => {
  try {
    // Only professors can view workshop participants
    if (req.user.userType !== 'Professor') {
      return res.status(403).json({
        success: false,
        message: 'Only professors can view workshop participants'
      });
    }

    const { id } = req.params;
    const workshop = await Workshop.findById(id)
      .select('name location startDateTime endDateTime capacity registrations createdBy')
      .populate('registrations.userId', 'username firstName lastName email');

    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    // Check if the professor is the creator of this workshop
    if (workshop.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only view participants for workshops you created'
      });
    }

    const totalRegistered = workshop.registrations.length;
    const remainingSpots = workshop.capacity - totalRegistered;

    res.json({
      success: true,
      data: {
        workshop: {
          name: workshop.name,
          location: workshop.location,
          startDateTime: workshop.startDateTime,
          endDateTime: workshop.endDateTime,
          capacity: workshop.capacity,
          totalRegistered,
          remainingSpots
        },
        participants: workshop.registrations.map(reg => ({
          _id: reg._id,
          name: reg.name,
          email: reg.email,
          studentStaffId: reg.studentStaffId,
          registeredAt: reg.registeredAt,
          paymentMethod: reg.paymentMethod,
          amountPaid: reg.amountPaid,
          user: reg.userId ? {
            username: reg.userId.username,
            firstName: reg.userId.firstName,
            lastName: reg.userId.lastName,
            email: reg.userId.email
          } : null
        }))
      }
    });

  } catch (error) {
    console.error('Get workshop participants error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Apply to Bazaar (Vendors only)
export const applyToBazaar = async (req, res) => {
  try {
    // Only vendors can apply
    if (req.user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can apply to bazaars'
      });
    }

    const { id } = req.params;
    const { attendees, boothSize } = req.body;

    // Validate attendees
    if (!attendees || !Array.isArray(attendees) || attendees.length === 0 || attendees.length > 5) {
      return res.status(400).json({
        success: false,
        message: 'Attendees must be an array with 1-5 entries'
      });
    }

    // Validate each attendee
    for (const attendee of attendees) {
      if (!attendee.name || !attendee.email) {
        return res.status(400).json({
          success: false,
          message: 'Each attendee must have a name and email'
        });
      }
    }

    // Validate booth size
    if (!boothSize || !['2x2', '4x4'].includes(boothSize)) {
      return res.status(400).json({
        success: false,
        message: 'Booth size must be either 2x2 or 4x4'
      });
    }

    const bazaar = await Bazaar.findById(id);
    
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Check if bazaar is upcoming
    if (new Date() >= bazaar.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot apply to a bazaar that has already started'
      });
    }

    // Check if registration deadline has passed
    if (new Date() >= bazaar.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Application deadline has passed'
      });
    }

    // Check if vendor has already applied
    const existingApplication = bazaar.vendorApplications.find(
      app => app.vendor.toString() === req.user.id
    );

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this bazaar'
      });
    }

    // Add application
    bazaar.vendorApplications.push({
      vendor: req.user.id,
      attendees,
      boothSize,
      status: 'pending',
      appliedAt: new Date()
    });

    await bazaar.save();

    // Notify Events Office about new vendor application
    await notifyEventsOffice(
      'bazaar_application',
      '🏪 New Bazaar Application',
      `${req.user.companyName} has applied to "${bazaar.name}" bazaar. Review the application in Vendor Applications.`,
      {}
    );

    res.json({
      success: true,
      message: 'Application submitted successfully',
      data: {
        bazaar: {
          _id: bazaar._id,
          name: bazaar.name
        }
      }
    });

  } catch (error) {
    console.error('Apply to bazaar error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get My Bazaar Applications (Vendors only)
export const getMyBazaarApplications = async (req, res) => {
  try {
    // Only vendors can view their applications
    if (req.user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can view applications'
      });
    }

    const bazaars = await Bazaar.find({
      'vendorApplications.vendor': req.user.id
    }).select('name location startDateTime endDateTime registrationDeadline shortDescription vendorApplications');

    // Filter to only include the vendor's own application in each bazaar
    const applicationsWithBazaars = bazaars.map(bazaar => {
      const myApplication = bazaar.vendorApplications.find(
        app => app.vendor.toString() === req.user.id
      );

      return {
        _id: bazaar._id,
        name: bazaar.name,
        location: bazaar.location,
        startDateTime: bazaar.startDateTime,
        endDateTime: bazaar.endDateTime,
        registrationDeadline: bazaar.registrationDeadline,
        shortDescription: bazaar.shortDescription,
        application: myApplication
      };
    });

    // Categorize by status and upcoming/past
    const now = new Date();
    const upcoming = applicationsWithBazaars.filter(b => b.endDateTime >= now);
    const past = applicationsWithBazaars.filter(b => b.endDateTime < now);

    res.json({
      success: true,
      data: {
        upcoming,
        past
      }
    });

  } catch (error) {
    console.error('Get my bazaar applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get All Bazaar Applications (Events Office/Admin only)
export const getAllBazaarApplications = async (req, res) => {
  try {
    // Only Events Office or Admin can view all applications
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can view all applications'
      });
    }

    const bazaars = await Bazaar.find({
      'vendorApplications.0': { $exists: true } // Only bazaars with applications
    })
      .populate('vendorApplications.vendor', 'username firstName lastName email companyName')
      .populate('vendorApplications.reviewedBy', 'username firstName lastName')
      .select('name location startDateTime endDateTime registrationDeadline shortDescription vendorApplications');

    // Filter for upcoming bazaars only
    const now = new Date();
    const upcomingBazaars = bazaars.filter(b => b.endDateTime >= now);

    res.json({
      success: true,
      data: {
        bazaars: upcomingBazaars
      }
    });

  } catch (error) {
    console.error('Get all bazaar applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Accept Bazaar Application (Events Office/Admin only)
export const acceptBazaarApplication = async (req, res) => {
  try {
    // Only Events Office or Admin can accept applications
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can accept applications'
      });
    }

    const { bazaarId, applicationId } = req.params;

    const bazaar = await Bazaar.findById(bazaarId);
    
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    const application = bazaar.vendorApplications.id(applicationId);
    
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    application.status = 'accepted';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    // Calculate participation fee
    const fee = calculateBazaarFee(application.boothSize, bazaar.location);
    application.participationFee = fee;
    application.paymentStatus = 'pending';
    
    // Set payment deadline to 3 days from now
    const paymentDeadline = new Date();
    paymentDeadline.setDate(paymentDeadline.getDate() + 3);
    application.paymentDeadline = paymentDeadline;

    await bazaar.save();

    // Send acceptance email to vendor
    const vendor = await User.findById(application.vendor);
    if (vendor) {
      try {
        await sendApplicationAcceptanceEmail(
          vendor,
          bazaar.name,
          'Bazaar',
          fee,
          paymentDeadline
        );
      } catch (emailError) {
        console.error('Failed to send application acceptance email:', emailError);
        // Don't fail the acceptance if email fails
      }
    }

    res.json({
      success: true,
      message: 'Application accepted successfully. Payment required within 3 days.',
      data: {
        participationFee: fee,
        paymentDeadline: paymentDeadline
      }
    });

  } catch (error) {
    console.error('Accept bazaar application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject Bazaar Application (Events Office/Admin only)
export const rejectBazaarApplication = async (req, res) => {
  try {
    // Only Events Office or Admin can reject applications
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can reject applications'
      });
    }

    const { bazaarId, applicationId } = req.params;

    const bazaar = await Bazaar.findById(bazaarId);
    
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    const application = bazaar.vendorApplications.id(applicationId);
    
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    application.status = 'rejected';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    await bazaar.save();

    // Send rejection email to vendor
    const vendor = await User.findById(application.vendor);
    if (vendor) {
      try {
        await sendApplicationRejectionEmail(
          vendor,
          bazaar.name,
          'Bazaar',
          application.rejectionReason || null
        );
      } catch (emailError) {
        console.error('Failed to send application rejection email:', emailError);
        // Don't fail the rejection if email fails
      }
    }

    res.json({
      success: true,
      message: 'Application rejected successfully'
    });

  } catch (error) {
    console.error('Reject bazaar application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// ==================== Platform Booth Applications ====================

// Apply for a platform booth
export const applyForPlatformBooth = async (req, res) => {
  try {
    // Only vendors can apply
    if (req.user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can apply for platform booths'
      });
    }

    const { attendees, duration, boothLocation, boothSize, startDate } = req.body;

    // Validation
    if (!attendees || !Array.isArray(attendees) || attendees.length === 0 || attendees.length > 5) {
      return res.status(400).json({
        success: false,
        message: 'You must provide between 1 and 5 attendees'
      });
    }

    // Validate each attendee
    for (const attendee of attendees) {
      if (!attendee.name || !attendee.email) {
        return res.status(400).json({
          success: false,
          message: 'Each attendee must have a name and email'
        });
      }
    }

    if (!duration || duration < 1 || duration > 4) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be between 1 and 4 weeks'
      });
    }

    if (!boothLocation) {
      return res.status(400).json({
        success: false,
        message: 'Booth location is required'
      });
    }

    if (!boothSize || !['2x2', '4x4'].includes(boothSize)) {
      return res.status(400).json({
        success: false,
        message: 'Booth size must be either 2x2 or 4x4'
      });
    }

    if (!startDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date is required'
      });
    }

    const start = new Date(startDate);
    if (start < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be in the past'
      });
    }

    // Calculate end date
    const end = new Date(start);
    end.setDate(end.getDate() + (duration * 7));

    // Check if location is already booked by accepted applications
    const acceptedApplications = await PlatformBoothApplication.find({
      boothLocation,
      status: 'accepted',
      $or: [
        { startDate: { $lte: end }, endDate: { $gte: start } }
      ]
    });

    if (acceptedApplications.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'This booth location is already booked for the selected dates'
      });
    }

    // Check for conflicting pending applications (for poll creation)
    const conflictingPendingApplications = await PlatformBoothApplication.find({
      boothLocation,
      status: 'pending',
      vendor: { $ne: req.user.id }, // Exclude current vendor
      $or: [
        { startDate: { $lte: end }, endDate: { $gte: start } }
      ]
    }).populate('vendor', 'companyName email');

    // Create application
    const application = new PlatformBoothApplication({
      vendor: req.user.id,
      attendees,
      duration,
      boothLocation,
      boothSize,
      startDate: start,
      endDate: end
    });

    await application.save();

    // If there's exactly one conflicting pending application, create a poll automatically
    if (conflictingPendingApplications.length === 1) {
      const conflictingApp = conflictingPendingApplications[0];
      const VendorPoll = (await import('../models/VendorPoll.js')).default;
      const { createPollAutomatically } = await import('./vendorPollController.js');
      
      // Check if a poll already exists for this conflict
      const existingPoll = await VendorPoll.findOne({
        location: boothLocation,
        status: 'active',
        'duration.startDate': start,
        'duration.endDate': end,
        vendors: { $all: [req.user.id, conflictingApp.vendor._id] }
      });

      if (existingPoll) {
        // Poll already exists, just notify
        await notifyEventsOffice(
          'booth_application',
          '🏗️ New Platform Booth Application',
          `${req.user.companyName} has applied for a platform booth at ${application.boothLocation}. A poll already exists for this conflict.`,
          {}
        );

        res.status(201).json({
          success: true,
          message: 'Application submitted. A poll already exists for this conflict.',
          data: { 
            application,
            pollExists: true,
            pollId: existingPoll._id
          }
        });
        return;
      }

      // Get Events Office user to create poll
      const eventsOffice = await User.findOne({ userType: 'EventsOffice' });
      
      if (eventsOffice) {
        try {
          // Create poll automatically using helper function
          const poll = await createPollAutomatically(
            req.user.id,
            conflictingApp.vendor._id,
            boothLocation,
            start,
            end,
            eventsOffice._id
          );

          // Notify Events Office about poll creation
          const formatDateForNotification = (date) => {
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
          };
          
          await notifyEventsOffice(
            'booth_application',
            '🗳️ Poll Created Automatically',
            `A poll has been created for booth ${boothLocation} between ${req.user.companyName} and ${conflictingApp.vendor.companyName}. The poll deadline is ${formatDateForNotification(poll.pollDeadline)}.`,
            {}
          );

          res.status(201).json({
            success: true,
            message: 'Application submitted. A poll has been created automatically due to a conflict with another vendor.',
            data: { 
              application,
              pollCreated: true,
              pollId: poll._id
            }
          });
        } catch (pollError) {
          console.error('Error creating poll automatically:', pollError);
          // Continue with normal application flow if poll creation fails
          await notifyEventsOffice(
            'booth_application',
            '🏗️ New Platform Booth Application',
            `${req.user.companyName} has applied for a platform booth at ${application.boothLocation}. Review the application in Booth Applications.`,
            {}
          );

          res.status(201).json({
            success: true,
            message: 'Platform booth application submitted successfully',
            data: { application }
          });
        }
      } else {
        // No Events Office found, proceed normally
        await notifyEventsOffice(
          'booth_application',
          '🏗️ New Platform Booth Application',
          `${req.user.companyName} has applied for a platform booth at ${application.boothLocation}. Review the application in Booth Applications.`,
          {}
        );

        res.status(201).json({
          success: true,
          message: 'Platform booth application submitted successfully',
          data: { application }
        });
      }
    } else {
      // No conflict or multiple conflicts - proceed normally
      await notifyEventsOffice(
        'booth_application',
        '🏗️ New Platform Booth Application',
        `${req.user.companyName} has applied for a platform booth at ${application.boothLocation}. Review the application in Booth Applications.`,
        {}
      );

      res.status(201).json({
        success: true,
        message: 'Platform booth application submitted successfully',
        data: { application }
      });
    }

  } catch (error) {
    console.error('Apply for platform booth error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get my platform booth applications
export const getMyPlatformBoothApplications = async (req, res) => {
  try {
    // Only vendors can access this
    if (req.user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can access this endpoint'
      });
    }

    const applications = await PlatformBoothApplication.find({ vendor: req.user.id })
      .populate('reviewedBy', 'username firstName lastName')
      .sort({ createdAt: -1 });

    // Categorize applications
    const now = new Date();
    const upcoming = applications.filter(app => 
      app.status === 'accepted' && new Date(app.startDate) > now
    );
    const active = applications.filter(app => 
      app.status === 'accepted' && 
      new Date(app.startDate) <= now && 
      new Date(app.endDate) >= now
    );
    const past = applications.filter(app => 
      app.status === 'accepted' && new Date(app.endDate) < now
    );
    const pending = applications.filter(app => app.status === 'pending');
    const rejected = applications.filter(app => app.status === 'rejected');

    res.json({
      success: true,
      data: {
        upcoming,
        active,
        past,
        pending,
        rejected,
        all: applications
      }
    });

  } catch (error) {
    console.error('Get my platform booth applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all platform booth applications (Events Office/Admin)
export const getAllPlatformBoothApplications = async (req, res) => {
  try {
    // Only Events Office or Admin can access this
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can access this endpoint'
      });
    }

    const applications = await PlatformBoothApplication.find({})
      .populate('vendor', 'username firstName lastName email companyName')
      .populate('reviewedBy', 'username firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { applications }
    });

  } catch (error) {
    console.error('Get all platform booth applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Accept platform booth application
export const acceptPlatformBoothApplication = async (req, res) => {
  try {
    // Only Events Office or Admin can accept applications
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can accept applications'
      });
    }

    const { applicationId } = req.params;

    const application = await PlatformBoothApplication.findById(applicationId);
    
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending applications can be accepted'
      });
    }

    // Check for conflicts again
    const conflicts = await PlatformBoothApplication.find({
      _id: { $ne: applicationId },
      boothLocation: application.boothLocation,
      status: 'accepted',
      $or: [
        { 
          startDate: { $lte: application.endDate }, 
          endDate: { $gte: application.startDate } 
        }
      ]
    });

    if (conflicts.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'This booth location conflicts with an already accepted application'
      });
    }

    application.status = 'accepted';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    // Calculate participation fee
    const fee = calculateBoothFee(application.duration, application.boothSize, application.boothLocation);
    application.participationFee = fee;
    application.paymentStatus = 'pending';
    
    // Set payment deadline to 3 days from now
    const paymentDeadline = new Date();
    paymentDeadline.setDate(paymentDeadline.getDate() + 3);
    application.paymentDeadline = paymentDeadline;

    await application.save();

    // Send acceptance email to vendor
    const vendor = await User.findById(application.vendor);
    if (vendor) {
      try {
        await sendApplicationAcceptanceEmail(
          vendor,
          'Platform Booth',
          'Booth',
          fee,
          paymentDeadline
        );
      } catch (emailError) {
        console.error('Failed to send application acceptance email:', emailError);
        // Don't fail the acceptance if email fails
      }
    }

    res.json({
      success: true,
      message: 'Application accepted successfully. Payment required within 3 days.',
      data: { 
        application,
        participationFee: fee,
        paymentDeadline: paymentDeadline
      }
    });

  } catch (error) {
    console.error('Accept platform booth application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reject platform booth application
export const rejectPlatformBoothApplication = async (req, res) => {
  try {
    // Only Events Office or Admin can reject applications
    if (req.user.userType !== 'EventsOffice' && req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office or Admin can reject applications'
      });
    }

    const { applicationId } = req.params;
    const { rejectionReason } = req.body;

    const application = await PlatformBoothApplication.findById(applicationId);
    
    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending applications can be rejected'
      });
    }

    application.status = 'rejected';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    if (rejectionReason) {
      application.rejectionReason = rejectionReason;
    }

    await application.save();

    // Send rejection email to vendor
    const vendor = await User.findById(application.vendor);
    if (vendor) {
      try {
        await sendApplicationRejectionEmail(
          vendor,
          'Platform Booth',
          'Booth',
          rejectionReason || null
        );
      } catch (emailError) {
        console.error('Failed to send application rejection email:', emailError);
        // Don't fail the rejection if email fails
      }
    }

    res.json({
      success: true,
      message: 'Application rejected successfully',
      data: { application }
    });

  } catch (error) {
    console.error('Reject platform booth application error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get accepted platform booths (public access)
export const getAcceptedPlatformBooths = async (req, res) => {
  try {
    const acceptedBooths = await PlatformBoothApplication.find({
      status: 'accepted',
      endDate: { $gte: new Date() } // Only show current/future booths
    })
      .populate('vendor', 'username firstName lastName email companyName')
      .sort({ startDate: 1 });

    res.json({
      success: true,
      data: { booths: acceptedBooths }
    });

  } catch (error) {
    console.error('Get accepted platform booths error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// ==================== RATINGS AND COMMENTS ====================

// Helper to get event model by type
const getEventModel = (eventType) => {
  switch (eventType) {
    case 'workshop': return Workshop;
    case 'trip': return Trip;
    case 'conference': return Conference;
    case 'bazaar': return Bazaar;
    default: return null;
  }
};

// Rate an event
export const rateEvent = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const { rating } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const EventModel = getEventModel(eventType);
    if (!EventModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    const event = await EventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event has ended
    if (!event.hasEnded()) {
      return res.status(400).json({
        success: false,
        message: 'You can only rate events that have ended'
      });
    }

    // Check if user attended the event (for workshops and trips)
    if (eventType === 'workshop' || eventType === 'trip') {
      if (!event.userAttended(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only rate events you attended'
        });
      }
    }

    // Check if user already rated
    const existingRatingIndex = event.ratings.findIndex(
      r => r.user.toString() === req.user._id.toString()
    );

    if (existingRatingIndex !== -1) {
      // Update existing rating
      event.ratings[existingRatingIndex].rating = rating;
      event.ratings[existingRatingIndex].ratedAt = new Date();
    } else {
      // Add new rating
      event.ratings.push({
        user: req.user._id,
        rating,
        ratedAt: new Date()
      });
    }

    await event.save();

    res.json({
      success: true,
      message: 'Rating submitted successfully',
      data: {
        averageRating: event.getAverageRating()
      }
    });

  } catch (error) {
    console.error('Rate event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Comment on an event
export const commentOnEvent = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment text is required'
      });
    }

    if (text.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Comment must be 1000 characters or less'
      });
    }

    const EventModel = getEventModel(eventType);
    if (!EventModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    const event = await EventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event has ended
    if (!event.hasEnded()) {
      return res.status(400).json({
        success: false,
        message: 'You can only comment on events that have ended'
      });
    }

    // Check if user attended the event (for workshops and trips)
    if (eventType === 'workshop' || eventType === 'trip') {
      if (!event.userAttended(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only comment on events you attended'
        });
      }
    }

    // Add comment
    event.comments.push({
      user: req.user._id,
      text: text.trim(),
      commentedAt: new Date(),
      isDeleted: false
    });

    await event.save();

    // Populate user data for response
    await event.populate('comments.user', 'username firstName lastName');

    // Get the newly added comment
    const newComment = event.comments[event.comments.length - 1].toObject();

    res.json({
      success: true,
      message: 'Comment added successfully',
      data: { comment: newComment }
    });

  } catch (error) {
    console.error('Comment on event error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Delete a comment (Admin only)
export const deleteComment = async (req, res) => {
  try {
    if (req.user.userType !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can delete comments'
      });
    }

    const { eventType, eventId, commentId } = req.params;

    const EventModel = getEventModel(eventType);
    if (!EventModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    const event = await EventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    const comment = event.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Get comment author before deleting
    const commentAuthor = await User.findById(comment.user);
    
    // Soft delete - mark as deleted
    comment.isDeleted = true;
    comment.deletedBy = req.user._id;
    comment.deletedAt = new Date();

    await event.save();

    // Send warning email to comment author if they are Student/Staff/TA/Professor/EventsOffice
    if (commentAuthor && ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'EventsOffice'].includes(commentAuthor.userType)) {
      try {
        const eventTypeName = eventType === 'workshop' ? 'Workshop' : 
                             eventType === 'trip' ? 'Trip' : 
                             eventType === 'bazaar' ? 'Bazaar' : 
                             eventType === 'conference' ? 'Conference' : 'Event';
        await sendCommentWarningEmail(commentAuthor, event.name, eventTypeName);
      } catch (emailError) {
        console.error('Failed to send comment warning email:', emailError);
        // Don't fail the deletion if email fails
      }
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });

  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
