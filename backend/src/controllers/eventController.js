// Models
import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import Conference from '../models/Conference.js';
import GymSession from '../models/GymSession.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';

// External libraries
import Joi from 'joi';
import path from 'path';

// Utilities
import { generateCertificatePDF } from '../utils/certificateGenerator.js';
import { sendEmailWithAttachment } from '../services/emailService.js';


// Validation schemas
const bazaarSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  location: Joi.string().min(1).max(200).required(),
  shortDescription: Joi.string().min(1).max(500).required(),
  registrationDeadline: Joi.date().required()
});

const tripSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  location: Joi.string().min(1).max(200).required(),
  price: Joi.number().min(0).required(),
  startDateTime: Joi.date().required(),
  endDateTime: Joi.date().required(),
  shortDescription: Joi.string().min(1).max(500).required(),
  capacity: Joi.number().min(1).required(),
  registrationDeadline: Joi.date().required()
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
  registrationDeadline: Joi.date().required()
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
  maxParticipants: Joi.number().min(1).max(50).required()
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
    const bazaars = await Bazaar.find({})
      .populate({
        path: 'vendorApplications.vendor',
        select: 'username firstName lastName email companyName'
      })
      .sort({ createdAt: -1 });

    // For each bazaar, filter to only show accepted vendor applications
    const bazaarsWithAcceptedVendors = bazaars.map(bazaar => {
      const bazaarObj = bazaar.toObject();
      bazaarObj.vendorApplications = bazaarObj.vendorApplications.filter(
        app => app.status === 'accepted'
      );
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
    const trips = await Trip.find({})
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { trips }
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

    const workshops = await Workshop.find(query)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { workshops }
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
    const conferences = await Conference.find({})
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { conferences }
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
    const { error, value } = gymSessionSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => detail.message)
      });
    }

    const gymSession = await GymSession.findOne({ _id: id, createdBy: req.user.id });
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    // Check if gym session has started (using virtual startDateTime)
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (new Date() >= startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit gym session that has already started'
      });
    }

    const updatedGymSession = await GymSession.findByIdAndUpdate(
      id,
      value,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Gym session updated successfully',
      data: { gymSession: updatedGymSession }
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
    const gymSession = await GymSession.findOne({ _id: id, createdBy: req.user.id });
    
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym Session not found'
      });
    }

    await GymSession.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Gym Session deleted successfully'
    });

  } catch (error) {
    console.error('Delete gym session error:', error);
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

    // Check access control restrictions
    const userType = req.user ? req.user.userType : null;
    if (userType && !workshop.canUserRegister(userType)) {
      const allowedTypes = workshop.accessControl.allowedUserTypes.join(', ');
      return res.status(403).json({
        success: false,
        message: `This workshop is restricted to: ${allowedTypes}`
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

    // Add registration
    workshop.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date()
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

// Update Workshop Access Control (Events Office only)
export const updateWorkshopAccessControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Only Events Office can update access control
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update access control'
      });
    }

    const workshop = await Workshop.findById(id);
    
    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    // Update access control
    workshop.accessControl.isRestricted = isRestricted || false;
    workshop.accessControl.allowedUserTypes = allowedUserTypes || [];

    await workshop.save();

    const updatedWorkshop = await Workshop.findById(id)
      .populate('professorsParticipating', 'username firstName lastName email')
      .populate('createdBy', 'username firstName lastName email')
      .populate('reviewedBy', 'username firstName lastName');

    res.json({
      success: true,
      message: 'Access control updated successfully',
      data: { workshop: updatedWorkshop }
    });

  } catch (error) {
    console.error('Update access control error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update Trip Access Control (Events Office only)
export const updateTripAccessControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Only Events Office can update access control
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update access control'
      });
    }

    const trip = await Trip.findByIdAndUpdate(
      id,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes: allowedUserTypes || []
        }
      },
      { new: true, runValidators: true }
    );

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: 'Trip not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Trip access control updated successfully',
      data: trip
    });
  } catch (error) {
    console.error('Error updating trip access control:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update trip access control',
      error: error.message
    });
  }
};

export const updateBazaarAccessControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Only Events Office can update access control
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update access control'
      });
    }

    const bazaar = await Bazaar.findByIdAndUpdate(
      id,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes: allowedUserTypes || []
        }
      },
      { new: true, runValidators: true }
    );

    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Bazaar access control updated successfully',
      data: bazaar
    });
  } catch (error) {
    console.error('Error updating bazaar access control:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update bazaar access control',
      error: error.message
    });
  }
};

export const updateConferenceAccessControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Only Events Office can update access control
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update access control'
      });
    }

    const conference = await Conference.findByIdAndUpdate(
      id,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes: allowedUserTypes || []
        }
      },
      { new: true, runValidators: true }
    );

    if (!conference) {
      return res.status(404).json({
        success: false,
        message: 'Conference not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Conference access control updated successfully',
      data: conference
    });
  } catch (error) {
    console.error('Error updating conference access control:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update conference access control',
      error: error.message
    });
  }
};

export const updateGymSessionAccessControl = async (req, res) => {
  try {
    const { id } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Only Events Office can update access control
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update access control'
      });
    }

    const gymSession = await GymSession.findByIdAndUpdate(
      id,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes: allowedUserTypes || []
        }
      },
      { new: true, runValidators: true }
    );

    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Gym session access control updated successfully',
      data: gymSession
    });
  } catch (error) {
    console.error('Error updating gym session access control:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update gym session access control',
      error: error.message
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

    // Check access control if user is authenticated
    if (req.user) {
      const userType = req.user.userType;
      if (!trip.canUserRegister(userType)) {
        return res.status(403).json({
          success: false,
          message: `Registration is restricted. Your user type (${userType}) is not allowed to register for this trip.`
        });
      }
    }

    // Add registration
    trip.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date()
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

// Register for Conference
export const registerForConference = async (req, res) => {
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

    const conference = await Conference.findById(id);
    
    if (!conference) {
      return res.status(404).json({
        success: false,
        message: 'Conference not found'
      });
    }

    // Check if registration deadline has passed
    if (new Date() >= conference.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if conference has already started
    if (new Date() >= conference.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Conference has already started'
      });
    }

    // Check if user is already registered (by email or userId)
    const alreadyRegistered = conference.registrations.some(
      reg => reg.email === email.toLowerCase() || 
             (req.user && reg.userId && reg.userId.toString() === req.user.id)
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this conference'
      });
    }

    // Check access control if user is authenticated
    if (req.user) {
      const userType = req.user.userType;
      if (!conference.canUserRegister(userType)) {
        return res.status(403).json({
          success: false,
          message: `Registration is restricted. Your user type (${userType}) is not allowed to register for this conference.`
        });
      }
    }

    // Add registration
    conference.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date()
    });

    await conference.save();

    res.json({
      success: true,
      message: 'Successfully registered for conference',
      data: { 
        conference: {
          _id: conference._id,
          name: conference.name,
          registrationsCount: conference.registrations.length
        }
      }
    });

  } catch (error) {
    console.error('Register for conference error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Register for Gym Session
export const registerForGymSession = async (req, res) => {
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

    const gymSession = await GymSession.findById(id);
    
    if (!gymSession) {
      return res.status(404).json({
        success: false,
        message: 'Gym session not found'
      });
    }

    // Check if registration deadline has passed
    if (new Date() >= gymSession.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if gym session has already started (using virtual startDateTime)
    if (gymSession.startDateTime && new Date() >= gymSession.startDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Gym session has already started'
      });
    }

    // Check if capacity is full
    if (gymSession.registrations.length >= gymSession.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Gym session is full'
      });
    }

    // Check if user is already registered (by email or userId)
    const alreadyRegistered = gymSession.registrations.some(
      reg => reg.email === email.toLowerCase() || 
             (req.user && reg.userId && reg.userId.toString() === req.user.id)
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this gym session'
      });
    }

    // Check access control if user is authenticated
    if (req.user) {
      const userType = req.user.userType;
      if (!gymSession.canUserRegister(userType)) {
        return res.status(403).json({
          success: false,
          message: `Registration is restricted. Your user type (${userType}) is not allowed to register for this gym session.`
        });
      }
    }

    // Add registration
    gymSession.registrations.push({
      name,
      email: email.toLowerCase(),
      studentStaffId,
      userId: req.user ? req.user.id : null,
      registeredAt: new Date()
    });

    await gymSession.save();

    res.json({
      success: true,
      message: 'Successfully registered for gym session',
      data: { 
        gymSession: {
          _id: gymSession._id,
          type: gymSession.type,
          date: gymSession.date,
          time: gymSession.time,
          registrationsCount: gymSession.registrations.length,
          maxParticipants: gymSession.maxParticipants
        }
      }
    });

  } catch (error) {
    console.error('Register for gym session error:', error);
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

    // Find all workshops, trips, conferences, and gym sessions where user is registered
    const [workshops, trips, conferences, gymSessions] = await Promise.all([
      Workshop.find({
        'registrations.userId': userId,
        status: 'published'
      }).select('name startDateTime endDateTime location registrations'),
      Trip.find({
        'registrations.userId': userId
      }).select('name startDateTime endDateTime location registrations'),
      Conference.find({
        'registrations.userId': userId
      }).select('name startDateTime endDateTime registrations'),
      GymSession.find({
        'registrations.userId': userId
      }).select('type date time duration maxParticipants registrations')
    ]);

    // Format registrations
    const workshopRegistrations = workshops.map(workshop => {
      const registration = workshop.registrations.find(reg => 
        reg.userId && reg.userId.toString() === userId
      );
      return {
        _id: workshop._id,
        type: 'workshop',
        name: workshop.name,
        startDateTime: workshop.startDateTime,
        endDateTime: workshop.endDateTime,
        location: workshop.location,
        registeredAt: registration.registeredAt
      };
    });

    const tripRegistrations = trips.map(trip => {
      const registration = trip.registrations.find(reg => 
        reg.userId && reg.userId.toString() === userId
      );
      return {
        _id: trip._id,
        type: 'trip',
        name: trip.name,
        startDateTime: trip.startDateTime,
        endDateTime: trip.endDateTime,
        location: trip.location,
        registeredAt: registration.registeredAt
      };
    });

    const conferenceRegistrations = conferences.map(conference => {
      const registration = conference.registrations.find(reg => 
        reg.userId && reg.userId.toString() === userId
      );
      return {
        _id: conference._id,
        type: 'conference',
        name: conference.name,
        startDateTime: conference.startDateTime,
        endDateTime: conference.endDateTime,
        registeredAt: registration.registeredAt
      };
    });

    const gymSessionRegistrations = gymSessions.map(gymSession => {
      const registration = gymSession.registrations.find(reg => 
        reg.userId && reg.userId.toString() === userId
      );
      return {
        _id: gymSession._id,
        type: 'gymSession',
        name: `${gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1)} Session`,
        date: gymSession.date,
        time: gymSession.time,
        duration: gymSession.duration,
        registeredAt: registration.registeredAt
      };
    });

    // Combine all registrations and sort by date
    const allRegistrations = [
      ...workshopRegistrations,
      ...tripRegistrations,
      ...conferenceRegistrations,
      ...gymSessionRegistrations
    ].sort((a, b) => {
      const dateA = a.startDateTime || a.date;
      const dateB = b.startDateTime || b.date;
      return new Date(dateA) - new Date(dateB);
    });

    res.json({
      success: true,
      data: { registrations: allRegistrations }
    });
  } catch (error) {
    console.error('Get my registrations error:', error);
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

    // Check access control restrictions
    const userType = req.user ? req.user.userType : null;
    if (userType && !bazaar.canUserRegister(userType)) {
      const allowedTypes = bazaar.accessControl.allowedUserTypes.join(', ');
      return res.status(403).json({
        success: false,
        message: `This bazaar is restricted to: ${allowedTypes}`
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

    await bazaar.save();

    res.json({
      success: true,
      message: 'Application accepted successfully'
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

    // Check if location is already booked for overlapping dates
    const existingApplications = await PlatformBoothApplication.find({
      boothLocation,
      status: { $in: ['pending', 'accepted'] },
      $or: [
        { startDate: { $lte: end }, endDate: { $gte: start } }
      ]
    });

    if (existingApplications.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'This booth location is already booked or has pending applications for the selected dates'
      });
    }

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

    res.status(201).json({
      success: true,
      message: 'Platform booth application submitted successfully',
      data: { application }
    });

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

    await application.save();

    res.json({
      success: true,
      message: 'Application accepted successfully',
      data: { application }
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
// ===========================
// SEND WORKSHOP CERTIFICATE
// ===========================
export const sendWorkshopCertificate = async (req, res) => {
  try {
    const { workshopId, registrationId } = req.params;

    // 1. Only Professors or TAs can send certificates
    if (!['Professor', 'TeacherAssistant'].includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Only professors or teacher assistants can send certificates'
      });
    }

    // 2. Load workshop
    const workshop = await Workshop.findById(workshopId);
    if (!workshop) {
      return res.status(404).json({ success: false, message: 'Workshop not found' });
    }

    // 3. Find attendee
    const attendee = workshop.registrations.id(registrationId);
    if (!attendee) {
      return res.status(404).json({ success: false, message: 'Attendee not found' });
    }

   // 4. Generate PDF
const pdfPath = path.join('certificates', `certificate-${registrationId}.pdf`);
await generateCertificatePDF(
  attendee.name,
  workshop.name,
  workshop.endDateTime,
  pdfPath
);

// 5. Send email with certificate
await sendEmailWithAttachment(
  attendee.email,
  `Your Workshop Certificate - ${workshop.name}`,
  `Dear ${attendee.name},\n\nPlease find attached your certificate of attendance for the workshop "${workshop.name}".\n\nBest regards,\nEvents Team`,
  pdfPath
);

// 6. Mark certificate sent
attendee.certificateSent = true;
await workshop.save();


    return res.json({
      success: true,
      message: `Certificate sent successfully to ${attendee.email}`
    });

  } catch (error) {
    console.error('Send certificate error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending certificate'
    });
  }
};

