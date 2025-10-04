import express from 'express';
import Joi from 'joi';
import Event from '../models/Event.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Validation schema
const createEventSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().required(),
  eventType: Joi.string().valid('bazaar', 'trip', 'competition', 'workshop', 'conference', 'career_fair').required(),
  location: Joi.string().required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
  capacity: Joi.number().integer().min(1).required()
});

// @route   GET /api/events
// @desc    Get all approved/published events
// @access  Public
router.get('/', async (req, res) => {
  try {
    const events = await Event.find({ 
      status: { $in: ['approved', 'published', 'active'] } 
    })
    .populate('organizer', 'firstName lastName email companyName')
    .sort({ startDate: 1 });

    res.json({
      success: true,
      events
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch events' });
  }
});

// @route   POST /api/events
// @desc    Create a new event
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    // Validate request body
    const { error } = createEventSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const eventData = {
      ...req.body,
      organizer: req.user._id,
      status: 'pending' // Events Office needs to approve
    };

    const event = await Event.create(eventData);

    res.status(201).json({
      success: true,
      eventId: event._id,
      message: 'Event created successfully'
    });
  } catch (error) {
    console.error('Event creation error:', error);
    res.status(500).json({ error: error.message || 'Failed to create event' });
  }
});

// @route   GET /api/events/:id
// @desc    Get event by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'firstName lastName email companyName')
      .populate('registered.user', 'firstName lastName email')
      .populate('ratings.user', 'firstName lastName')
      .populate('comments.user', 'firstName lastName');

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({
      success: true,
      event
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch event' });
  }
});

export default router;
