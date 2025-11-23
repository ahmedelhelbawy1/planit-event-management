import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import Conference from '../models/Conference.js';
import GymSession from '../models/GymSession.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';
import path from 'path';
import fs from 'fs';
import Notification from '../models/Notification.js';
import { getIO } from '../utils/socket.js';
import Joi from 'joi';
import { generateCertificatePDF } from '../utils/certificateGenerator.js';
import { sendCertificateEmail } from '../services/emailService.js';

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

export const sendWorkshopCertificate = async (req, res) => {
  try {
    const { id, registrationId } = req.params;

    const allowedRoles = ['Professor', 'TeacherAssistant', 'EventsOffice'];
    if (!allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Only professors, teaching assistants and Events Office can send certificates'
      });
    }

    const workshop = await Workshop.findById(id);

    if (!workshop) {
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }

    if (req.user.userType === 'Professor' && workshop.createdBy.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to manage this workshop'
      });
    }

    if (req.user.userType === 'TeacherAssistant') {
      const isParticipating = (workshop.professorsParticipating || []).some(
        (p) => p.toString() === req.user.id
      );
      if (!isParticipating) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to manage this workshop'
        });
      }
    }

    if (new Date() <= new Date(workshop.endDateTime)) {
      return res.status(400).json({
        success: false,
        message: 'Certificates can only be sent after the workshop has ended'
      });
    }

    const registration = workshop.registrations.id(registrationId);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    if (registration.certificateSent) {
      return res.status(400).json({
        success: false,
        message: 'Certificate already sent for this participant'
      });
    }

    const certificatesDir = path.join(process.cwd(), 'certificates');
    if (!fs.existsSync(certificatesDir)) {
      fs.mkdirSync(certificatesDir, { recursive: true });
    }

    const safeWorkshopName = workshop.name.replace(/[^a-z0-9]/gi, '_');
    const safeRecipient = registration.name.replace(/[^a-z0-9]/gi, '_');
    const fileName = `certificate_${safeWorkshopName}_${safeRecipient}_${registrationId}.pdf`;
    const filePath = path.join(certificatesDir, fileName);

    await generateCertificatePDF(
      registration.name,
      workshop.name,
      workshop.endDateTime,
      filePath
    );

    const emailResult = await sendCertificateEmail({
      recipientName: registration.name,
      recipientEmail: registration.email,
      workshopName: workshop.name,
      workshopDate: workshop.endDateTime,
      attachmentPath: filePath
    });

    if (!emailResult.success) {
      await fs.promises.unlink(filePath).catch(() => {});
      return res.status(500).json({
        success: false,
        message: 'Failed to send certificate email',
        error: emailResult.error
      });
    }

    registration.certificateSent = true;
    registration.certificateSentAt = new Date();
    registration.certificateFilePath = filePath;

    await workshop.save();

    return res.json({
      success: true,
      message: 'Certificate sent successfully',
      data: {
        registration: {
          _id: registration._id,
          name: registration.name,
          email: registration.email,
          certificateSent: registration.certificateSent,
          certificateSentAt: registration.certificateSentAt
        }
      }
    });

  } catch (error) {
    console.error('Send workshop certificate error:', error);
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

    // Create a notification for the Events Office so they can review the new workshop
    try {
      const notif = await Notification.create({
        recipientRole: 'EventsOffice',
        type: 'workshop-submission',
        payload: {
          workshopId: workshop._id,
          name: workshop.name,
          createdBy: req.user.id,
        }
      });

      // Emit real-time notification to EventsOffice room if socket is available
      try {
        const io = getIO();
        if (io) {
          io.to('EventsOffice').emit('notification', notif);
        }
      } catch (emitErr) {
        console.error('Failed to emit real-time notification:', emitErr);
      }
    } catch (notifErr) {
      console.error('Failed to create notification for workshop submission:', notifErr);
    }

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

export const getCertificateWorkshops = async (req, res) => {
  try {
    // Only professors, TAs, and Events Office can access certificate workshops
    const allowedRoles = ['Professor', 'TeacherAssistant', 'EventsOffice'];
    if (!allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Only professors, teaching assistants and Events Office can manage certificates'
      });
    }

    let query = {
      status: 'published',
      endDateTime: { $lt: new Date() }, // Workshop has ended
      'registrations.0': { $exists: true } // Has at least one registration
    };

    // Filter based on user role
    if (req.user.userType === 'Professor') {
      // Professors see their own workshops
      query.createdBy = req.user.id;
    } else if (req.user.userType === 'TeacherAssistant') {
      // TAs see workshops where they are listed as participating
      query.professorsParticipating = req.user.id;
    }
    // Events office sees all workshops (no additional filter)

    const workshops = await Workshop.find(query)
      .populate('createdBy', 'username email firstName lastName')
      .populate('professorsParticipating', 'username email firstName lastName')
      .sort({ endDateTime: -1 });

    res.json({
      success: true,
      data: {
        workshops
      }
    });
  } catch (error) {
    console.error('Error fetching certificate workshops:', error);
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
    // Teacher assistants see workshops they participate in
    // Events office sees all workshops
    
    let query = {};
    
    // If no user or regular user, show only published workshops
    if (!req.user) {
      query.status = 'published';
    } else if (req.user.userType === 'Professor') {
      // Professors see their own workshops
      query.createdBy = req.user.id;
    } else if (req.user.userType === 'TeacherAssistant') {
      // TAs see workshops where they are listed as participating
      query.professorsParticipating = req.user.id;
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

// Helper to map eventType to model and model name
const getModelByType = (type) => {
  switch (type) {
    case 'bazaar':
      return { model: Bazaar, modelName: 'Bazaar' };
    case 'trip':
      return { model: Trip, modelName: 'Trip' };
    case 'workshop':
      return { model: Workshop, modelName: 'Workshop' };
    case 'conference':
      return { model: Conference, modelName: 'Conference' };
    case 'gymSession':
      return { model: GymSession, modelName: 'GymSession' };
    default:
      return null;
  }
};

// Add event to user's favorites (Students/Staff/TA/Professors only)
export const addFavorite = async (req, res) => {
  try {
    const allowedRoles = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
    if (!req.user || !allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied. Only students, staff, TAs and professors can favorite events.' });
    }

    const { eventType, id } = req.params;
    const mapping = getModelByType(eventType);
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Invalid event type' });
    }

    // Check event exists
    const eventObj = await mapping.model.findById(id);
    if (!eventObj) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const user = await (await import('../models/User.js')).default.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const already = user.favorites && user.favorites.some(f => f.event && f.event.toString() === id && f.eventType === eventType);
    if (already) {
      return res.status(409).json({ success: false, message: 'Event already in favorites' });
    }

    user.favorites = user.favorites || [];
    user.favorites.push({ eventType, event: id, eventModel: mapping.modelName });
    await user.save();

    res.json({ success: true, message: 'Event added to favorites' });
  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Remove event from favorites
export const removeFavorite = async (req, res) => {
  try {
    const allowedRoles = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
    if (!req.user || !allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied. Only students, staff, TAs and professors can remove favorites.' });
    }

    const { eventType, id } = req.params;
    const mapping = getModelByType(eventType);
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Invalid event type' });
    }

    const user = await (await import('../models/User.js')).default.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const beforeCount = user.favorites ? user.favorites.length : 0;
    user.favorites = (user.favorites || []).filter(f => !(f.event && f.event.toString() === id && f.eventType === eventType));
    if (user.favorites.length === beforeCount) {
      return res.status(404).json({ success: false, message: 'Favorite not found' });
    }

    await user.save();
    res.json({ success: true, message: 'Event removed from favorites' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get current user's favorites with populated event data
export const getFavorites = async (req, res) => {
  try {
    const allowedRoles = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
    if (!req.user || !allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied. Only students, staff, TAs and professors can view favorites.' });
    }

    const user = await (await import('../models/User.js')).default.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const results = await Promise.all((user.favorites || []).map(async (fav) => {
      try {
        const mapping = getModelByType(fav.eventType);
        if (!mapping) return null;
        const data = await mapping.model.findById(fav.event).lean();
        return {
          eventType: fav.eventType,
          event: data,
          addedAt: fav.addedAt
        };
      } catch (e) {
        return null;
      }
    }));

    res.json({ success: true, data: { favorites: results.filter(Boolean) } });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Check if a specific event is favorited by current user
export const getFavoriteStatus = async (req, res) => {
  try {
    const allowedRoles = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
    if (!req.user || !allowedRoles.includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const { eventType, id } = req.params;
    const mapping = getModelByType(eventType);
    if (!mapping) {
      return res.status(400).json({ success: false, message: 'Invalid event type' });
    }

    const user = await (await import('../models/User.js')).default.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isFav = (user.favorites || []).some(f => f.eventType === eventType && f.event && f.event.toString() === id);

    res.json({ success: true, data: { isFavorite: !!isFav } });
  } catch (error) {
    console.error('Get favorite status error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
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

export const getWorkshopParticipants = async (req, res) => {
  try {
    console.log('🔍 getWorkshopParticipants called');
    console.log('📝 Workshop ID:', req.params.id);
    console.log('👤 User:', req.user ? `${req.user.username} (${req.user.userType})` : 'Not authenticated');
    
    const { id } = req.params;
    
    // Find the workshop
    const workshop = await Workshop.findById(id)
      .populate('registrations.userId', 'username firstName lastName email userType profile');
    
    if (!workshop) {
      console.log('❌ Workshop not found');
      return res.status(404).json({
        success: false,
        message: 'Workshop not found'
      });
    }
    
    console.log('✅ Workshop found:', workshop.name);
    console.log('👥 Workshop created by:', workshop.createdBy);
    console.log('🔐 Requesting user ID:', req.user.id);
    
    // Only professor who created the workshop or Events Office can view participants
    if (req.user.userType !== 'EventsOffice' && workshop.createdBy.toString() !== req.user.id) {
      console.log('❌ Access denied - not workshop creator');
      return res.status(403).json({
        success: false,
        message: 'Only the workshop creator or Events Office can view participants'
      });
    }
    
    // Calculate remaining spots
    const totalCapacity = workshop.capacity;
    const registeredCount = workshop.registrations.length;
    const remainingSpots = totalCapacity - registeredCount;
    
    // Format participants data
    const participants = workshop.registrations.map(registration => ({
      registrationId: registration._id,
      registeredAt: registration.registeredAt,
      user: registration.userId ? {
        id: registration.userId._id,
        username: registration.userId.username,
        firstName: registration.userId.firstName,
        lastName: registration.userId.lastName,
        email: registration.userId.email,
        userType: registration.userId.userType,
        profile: registration.userId.profile || {}
      } : null,
      // Fallback for registrations without user reference
      name: registration.name,
      email: registration.email,
      studentStaffId: registration.studentStaffId
    }));
    
    res.json({
      success: true,
      data: {
        workshop: {
          id: workshop._id,
          name: workshop.name,
          capacity: totalCapacity,
          registeredCount,
          remainingSpots,
          registrationDeadline: workshop.registrationDeadline,
          startDateTime: workshop.startDateTime,
          status: workshop.status
        },
        participants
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

export const cancelGymSession = async (req, res) => {
  try {
    const { id } = req.params;

    const gymSession = await GymSession.findById(id);
    if (!gymSession) {
      return res.status(404).json({ success: false, message: 'Gym session not found' });
    }

    // Check if gym session has started (cannot cancel if already started)
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    if (new Date() >= startDateTime) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a session that has already started' });
    }

    gymSession.status = 'canceled';
    await gymSession.save();

    res.json({ success: true, message: 'Gym session canceled', data: { gymSession } });
  } catch (error) {
    console.error('Cancel gym session error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const reopenGymSession = async (req, res) => {
  try {
    const { id } = req.params;

    const gymSession = await GymSession.findById(id);
    if (!gymSession) {
      return res.status(404).json({ success: false, message: 'Gym session not found' });
    }

    if (gymSession.status !== 'canceled') {
      return res.status(400).json({ success: false, message: 'Gym session is not canceled' });
    }

    // Prevent reopening if the session has already started or passed
    const startDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    if (new Date() >= startDateTime) {
      return res.status(400).json({ success: false, message: 'Cannot reopen a session that has already started or passed' });
    }

    gymSession.status = 'scheduled';
    await gymSession.save();

    res.json({ success: true, message: 'Gym session reopened', data: { gymSession } });
  } catch (error) {
    console.error('Reopen gym session error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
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
    if (workshop.accessControl?.isRestricted) {
      const userType = req.user ? req.user.userType : null;
      
      // If workshop is restricted and user is not logged in, deny registration
      if (!userType) {
        return res.status(403).json({
          success: false,
          message: 'This workshop is restricted. You must be logged in to register.'
        });
      }
      
      // Check if user's type is allowed
      if (!workshop.canUserRegister(userType)) {
        const allowedTypes = workshop.accessControl.allowedUserTypes.join(', ');
        return res.status(403).json({
          success: false,
          message: `This workshop is restricted to: ${allowedTypes}`
        });
      }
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

    // Check access control restrictions
    if (trip.accessControl?.isRestricted) {
      const userType = req.user ? req.user.userType : null;
      
      // If trip is restricted and user is not logged in, deny registration
      if (!userType) {
        return res.status(403).json({
          success: false,
          message: 'This trip is restricted. You must be logged in to register.'
        });
      }
      
      // Check if user's type is allowed
      if (!trip.canUserRegister(userType)) {
        const allowedTypes = trip.accessControl.allowedUserTypes.join(', ');
        return res.status(403).json({
          success: false,
          message: `This trip is restricted to: ${allowedTypes}`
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
    if (new Date() > new Date(conference.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if conference has started
    if (new Date() >= new Date(conference.startDateTime)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for a conference that has already started'
      });
    }

    // Check if user is already registered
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

    // Check access control restrictions
    if (conference.accessControl?.isRestricted) {
      const userType = req.user ? req.user.userType : null;
      
      // If conference is restricted and user is not logged in, deny registration
      if (!userType) {
        return res.status(403).json({
          success: false,
          message: 'This conference is restricted. You must be logged in to register.'
        });
      }
      
      // Check if user's type is allowed
      if (!conference.canUserRegister(userType)) {
        const allowedTypes = conference.accessControl.allowedUserTypes.join(', ');
        return res.status(403).json({
          success: false,
          message: `This conference is restricted to: ${allowedTypes}`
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
    if (new Date() > new Date(gymSession.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if gym session has started
    const sessionDateTime = new Date(gymSession.date);
    const [hours, minutes] = gymSession.time.split(':');
    sessionDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    if (new Date() >= sessionDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for a session that has already started'
      });
    }

    // Check if session is full
    if (gymSession.registrations.length >= gymSession.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Session is full'
      });
    }

    // Check if user is already registered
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

    // Check access control restrictions
    if (gymSession.accessControl?.isRestricted) {
      const userType = req.user ? req.user.userType : null;
      
      // If gym session is restricted and user is not logged in, deny registration
      if (!userType) {
        return res.status(403).json({
          success: false,
          message: 'This gym session is restricted. You must be logged in to register.'
        });
      }
      
      // Check if user's type is allowed
      if (!gymSession.canUserRegister(userType)) {
        const allowedTypes = gymSession.accessControl.allowedUserTypes.join(', ');
        return res.status(403).json({
          success: false,
          message: `This gym session is restricted to: ${allowedTypes}`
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
          registrationsCount: gymSession.registrations.length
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

    // Find all workshops and trips where user is registered
    const workshops = await Workshop.find({
      'registrations.userId': userId,
      status: 'published'
    }).select('name location startDateTime endDateTime registrationDeadline shortDescription facultyResponsible');

    const trips = await Trip.find({
      'registrations.userId': userId
    }).select('name location startDateTime endDateTime registrationDeadline shortDescription price');

    const conferences = await Conference.find({
      'registrations.userId': userId
    }).select('name startDateTime endDateTime registrationDeadline shortDescription conferenceWebsiteLink');

    const gymSessions = await GymSession.find({
      'registrations.userId': userId
    }).select('type date time duration maxParticipants');

    // Categorize as upcoming or past
    const now = new Date();
    
    const upcomingWorkshops = workshops.filter(w => w.endDateTime >= now);
    const pastWorkshops = workshops.filter(w => w.endDateTime < now);
    
    const upcomingTrips = trips.filter(t => t.endDateTime >= now);
    const pastTrips = trips.filter(t => t.endDateTime < now);

    const upcomingConferences = conferences.filter(c => c.endDateTime >= now);
    const pastConferences = conferences.filter(c => c.endDateTime < now);

    const upcomingGymSessions = gymSessions.filter(g => {
      const sessionDateTime = new Date(g.date);
      const [hours, minutes] = g.time.split(':');
      sessionDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      return sessionDateTime >= now;
    });
    const pastGymSessions = gymSessions.filter(g => {
      const sessionDateTime = new Date(g.date);
      const [hours, minutes] = g.time.split(':');
      sessionDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      return sessionDateTime < now;
    });

    res.json({
      success: true,
      data: {
        upcoming: {
          workshops: upcomingWorkshops,
          trips: upcomingTrips,
          conferences: upcomingConferences,
          gymSessions: upcomingGymSessions
        },
        past: {
          workshops: pastWorkshops,
          trips: pastTrips,
          conferences: pastConferences,
          gymSessions: pastGymSessions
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

    // Check access control restrictions
    if (!bazaar.canUserRegister(req.user.userType)) {
      const allowedTypes = bazaar.accessControl.allowedUserTypes.join(', ');
      return res.status(403).json({
        success: false,
        message: `This bazaar is restricted to: ${allowedTypes}`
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

// Withdraw Bazaar Application (Vendors only)
export const withdrawBazaarApplication = async (req, res) => {
  try {
    // Only vendors can withdraw applications
    if (req.user.userType !== 'Vendor') {
      return res.status(403).json({
        success: false,
        message: 'Only vendors can withdraw bazaar applications'
      });
    }

    const { id } = req.params;
    const bazaar = await Bazaar.findById(id);
    
    if (!bazaar) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // Find the vendor's application
    const applicationIndex = bazaar.vendorApplications.findIndex(
      app => app.vendor.toString() === req.user.id
    );

    if (applicationIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    const application = bazaar.vendorApplications[applicationIndex];

    // Check if payment has been made
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw application after payment has been made'
      });
    }

    // Remove the application
    bazaar.vendorApplications.splice(applicationIndex, 1);
    await bazaar.save();

    res.json({
      success: true,
      message: 'Application withdrawn successfully'
    });

  } catch (error) {
    console.error('Withdraw bazaar application error:', error);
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

// Vendor uploads attendee ID files for a platform booth application
export const uploadBoothAttendeeIds = async (req, res) => {
  try {
    const { id } = req.params; // application id
    const application = await PlatformBoothApplication.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Only the vendor who owns the application can upload attendee IDs
    if (!req.user || application.vendor.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Expect a multipart/form-data request with an `attendees` field (JSON string) and files named file0,file1,...
    const attendeesJson = req.body.attendees;
    let attendees = [];
    if (attendeesJson) {
      try { attendees = JSON.parse(attendeesJson); } catch (e) { attendees = []; }
    }

    // Map uploaded files to attendees by index
    // req.files may be an object of arrays (if using multer.fields)
    const files = req.files || {};

    // flatten files: multer may put files under keys like file0, file1
    const fileMap = {};
    Object.keys(files).forEach(k => {
      const arr = files[k];
      if (Array.isArray(arr) && arr.length > 0) {
        fileMap[k] = arr[0];
      }
    });

    // For each attendee in the provided array, if matching file exists (file{index}), set idUrl
    for (let i = 0; i < attendees.length; i++) {
      const fkey = `file${i}`;
      if (fileMap[fkey]) {
        const f = fileMap[fkey];
        // create a public path (server serves /uploads)
        const publicPath = `/${path.relative(process.cwd(), f.path).replace(/\\/g, '/')}`;
        attendees[i].idUrl = publicPath;
      }
    }

    // Replace application's attendees with provided list (or merge? we replace to keep it simple)
    application.attendees = attendees;
    await application.save();

    res.json({ success: true, message: 'Attendees uploaded', data: { attendees: application.attendees } });
  } catch (error) {
    console.error('Upload booth attendee IDs error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Access Control Controller Functions
export const updateWorkshopAccessControl = async (req, res) => {
  try {
    const { workshopId } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Validate input
    if (typeof isRestricted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isRestricted must be a boolean' });
    }

    if (!Array.isArray(allowedUserTypes)) {
      return res.status(400).json({ success: false, message: 'allowedUserTypes must be an array' });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];
    const invalidUserTypes = allowedUserTypes.filter(type => !validUserTypes.includes(type));
    
    if (invalidUserTypes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user types: ${invalidUserTypes.join(', ')}` 
      });
    }

    // Find and update workshop
    const workshop = await Workshop.findByIdAndUpdate(
      workshopId,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes
        }
      },
      { new: true, runValidators: true }
    );

    if (!workshop) {
      return res.status(404).json({ success: false, message: 'Workshop not found' });
    }

    res.json({ 
      success: true, 
      message: 'Workshop access control updated successfully',
      data: workshop.accessControl
    });
  } catch (error) {
    console.error('Update workshop access control error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updateTripAccessControl = async (req, res) => {
  try {
    const { tripId } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Validate input
    if (typeof isRestricted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isRestricted must be a boolean' });
    }

    if (!Array.isArray(allowedUserTypes)) {
      return res.status(400).json({ success: false, message: 'allowedUserTypes must be an array' });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];
    const invalidUserTypes = allowedUserTypes.filter(type => !validUserTypes.includes(type));
    
    if (invalidUserTypes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user types: ${invalidUserTypes.join(', ')}` 
      });
    }

    // Find and update trip
    const trip = await Trip.findByIdAndUpdate(
      tripId,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes
        }
      },
      { new: true, runValidators: true }
    );

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    res.json({ 
      success: true, 
      message: 'Trip access control updated successfully',
      data: trip.accessControl
    });
  } catch (error) {
    console.error('Update trip access control error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updateBazaarAccessControl = async (req, res) => {
  try {
    const { bazaarId } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Validate input
    if (typeof isRestricted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isRestricted must be a boolean' });
    }

    if (!Array.isArray(allowedUserTypes)) {
      return res.status(400).json({ success: false, message: 'allowedUserTypes must be an array' });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];
    const invalidUserTypes = allowedUserTypes.filter(type => !validUserTypes.includes(type));
    
    if (invalidUserTypes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user types: ${invalidUserTypes.join(', ')}` 
      });
    }

    // Find and update bazaar
    const bazaar = await Bazaar.findByIdAndUpdate(
      bazaarId,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes
        }
      },
      { new: true, runValidators: true }
    );

    if (!bazaar) {
      return res.status(404).json({ success: false, message: 'Bazaar not found' });
    }

    res.json({ 
      success: true, 
      message: 'Bazaar access control updated successfully',
      data: bazaar.accessControl
    });
  } catch (error) {
    console.error('Update bazaar access control error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updateConferenceAccessControl = async (req, res) => {
  try {
    const { conferenceId } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Validate input
    if (typeof isRestricted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isRestricted must be a boolean' });
    }

    if (!Array.isArray(allowedUserTypes)) {
      return res.status(400).json({ success: false, message: 'allowedUserTypes must be an array' });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];
    const invalidUserTypes = allowedUserTypes.filter(type => !validUserTypes.includes(type));
    
    if (invalidUserTypes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user types: ${invalidUserTypes.join(', ')}` 
      });
    }

    // Find and update conference
    const conference = await Conference.findByIdAndUpdate(
      conferenceId,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes
        }
      },
      { new: true, runValidators: true }
    );

    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found' });
    }

    res.json({ 
      success: true, 
      message: 'Conference access control updated successfully',
      data: conference.accessControl
    });
  } catch (error) {
    console.error('Update conference access control error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updateGymSessionAccessControl = async (req, res) => {
  try {
    const { gymSessionId } = req.params;
    const { isRestricted, allowedUserTypes } = req.body;

    // Validate input
    if (typeof isRestricted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isRestricted must be a boolean' });
    }

    if (!Array.isArray(allowedUserTypes)) {
      return res.status(400).json({ success: false, message: 'allowedUserTypes must be an array' });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor'];
    const invalidUserTypes = allowedUserTypes.filter(type => !validUserTypes.includes(type));
    
    if (invalidUserTypes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid user types: ${invalidUserTypes.join(', ')}` 
      });
    }

    // Find and update gym session
    const gymSession = await GymSession.findByIdAndUpdate(
      gymSessionId,
      {
        accessControl: {
          isRestricted,
          allowedUserTypes
        }
      },
      { new: true, runValidators: true }
    );

    if (!gymSession) {
      return res.status(404).json({ success: false, message: 'Gym session not found' });
    }

    res.json({ 
      success: true, 
      message: 'Gym session access control updated successfully',
      data: gymSession.accessControl
    });
  } catch (error) {
    console.error('Update gym session access control error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
