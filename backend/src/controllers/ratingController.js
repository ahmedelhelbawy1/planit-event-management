import Rating from '../models/Rating.js';
import mongoose from 'mongoose';
import { Types } from 'mongoose';
import Joi from 'joi';
import Bazaar from '../models/Bazaar.js';
import Workshop from '../models/Workshop.js';
import Trip from '../models/Trip.js';
import Conference from '../models/Conference.js';
import GymSession from '../models/GymSession.js';

// Map event types to their models
const eventModels = {
  'Bazaar': Bazaar,
  'Workshop': Workshop,
  'Trip': Trip,
  'Conference': Conference,
  'GymSession': GymSession
};

// Validation schema for rating submission
const ratingSchema = Joi.object({
  eventType: Joi.string().valid('Bazaar', 'Trip', 'Workshop', 'Conference', 'GymSession').required(),
  eventId: Joi.string().required(),
  rating: Joi.number().min(1).max(5).required(),
  comment: Joi.string().max(1000).allow('').optional()
});

// Submit or update a rating
// Submit or update a rating
const submitRating = async (req, res) => {
  try {
    console.log('submitRating params:', req.params);
    console.log('submitRating body:', req.body);
    console.log('submitRating user:', req.user);

    // 👇 نجمع الداتا من params + body عشان الـ Joi
    const payload = {
      eventType: req.params.eventType,
      eventId: req.params.eventId,
      rating: req.body.rating,
      comment: req.body.comment || ''
    };

    const { error, value } = ratingSchema.validate(payload);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map((d) => d.message)
      });
    }

    const { eventType, eventId, rating, comment } = value;

    // تأكد إن عندك user جاي من authenticate middleware
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated for rating'
      });
    }

    const userId = req.user.id;
    const userName = req.user.name || req.user.fullName || '';
    const userRole = req.user.userType || req.user.role || '';

    // هنا مش هنستخدم ObjectId يدوي، هنسيب Mongoose يعمل casting
    const existingRating = await Rating.findOne({
      eventType,
      eventId,
      user: userId
    });

    let result;
    if (existingRating) {
      existingRating.rating = rating;
      existingRating.comment = comment || existingRating.comment;
      result = await existingRating.save();
    } else {
      const newRating = new Rating({
        eventType,
        eventId,
        user: userId,
        rating,
        comment,
        userName,
        userRole
      });
      result = await newRating.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Rating submitted successfully',
      data: result
    });
  } catch (error) {
    console.error('Error submitting rating:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit rating',
      error: error.message
    });
  }
};


// Get ratings for an event
const getEventRatings = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Validate event type
    if (!['Bazaar', 'Trip', 'Workshop', 'Conference', 'GymSession'].includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    // Check if event exists
    const EventModel = eventModels[eventType];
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

    // Get paginated ratings
    const ratings = await Rating.find({ eventType, eventId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    // Get total count for pagination
    const count = await Rating.countDocuments({ eventType, eventId });

    res.status(200).json({
      success: true,
      data: {
        ratings,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        totalRatings: count,
        averageRating: event.averageRating || 0
      }
    });
  } catch (error) {
    console.error('Error fetching ratings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch ratings',
      error: error.message
    });
  }
};

// Get user's rating for an event
const getUserRating = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const userId = req.user.id;

    const rating = await Rating.findOne({
      eventType,
      eventId,
      user: userId
    });

    res.status(200).json({
      success: true,
      data: rating
    });
  } catch (error) {
    console.error('Error fetching user rating:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user rating',
      error: error.message
    });
  }
};

export { submitRating, getEventRatings, getUserRating };
