import mongoose from 'mongoose';
import User from '../models/User.js';
import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import Conference from '../models/Conference.js';

// Helper function to get event model
const getEventModel = (eventType) => {
  switch (eventType) {
    case 'bazaar':
      return { Model: Bazaar, ModelName: 'Bazaar' };
    case 'trip':
      return { Model: Trip, ModelName: 'Trip' };
    case 'workshop':
      return { Model: Workshop, ModelName: 'Workshop' };
    case 'conference':
      return { Model: Conference, ModelName: 'Conference' };
    default:
      return null;
  }
};

// @desc    Add event to favorites
// @route   POST /api/favorites/:eventType/:eventId
// @access  Protected (Student, Staff, TA, Professor)
export const addToFavorites = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const userId = req.user.id;

    console.log('Add to favorites - eventType:', eventType, 'eventId:', eventId);

    // Validate event type
    const eventModelInfo = getEventModel(eventType);
    if (!eventModelInfo) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    // Validate and convert eventId to ObjectId
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const eventObjectId = new mongoose.Types.ObjectId(eventId);

    // Check if event exists
    const event = await eventModelInfo.Model.findById(eventObjectId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Initialize favorites array if it doesn't exist
    if (!user.favorites) {
      user.favorites = [];
    }

    // Clean up any corrupted favorites (with undefined eventId)
    user.favorites = user.favorites.filter(fav => fav.eventId != null);

    // Check if already in favorites
    const alreadyFavorited = user.favorites.some(
      fav => fav.eventId && fav.eventId.toString() === eventObjectId.toString() && fav.eventType === eventType
    );

    if (alreadyFavorited) {
      return res.status(400).json({
        success: false,
        message: 'Event already in favorites'
      });
    }

    // Add to favorites
    const favoriteEntry = {
      eventType,
      eventId: eventObjectId,
      eventModel: eventModelInfo.ModelName,
      savedAt: new Date()
    };

    user.favorites.push(favoriteEntry);

    await user.save();

    res.json({
      success: true,
      message: 'Event added to favorites',
      data: { favorites: user.favorites }
    });

  } catch (error) {
    console.error('Add to favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Remove event from favorites
// @route   DELETE /api/favorites/:eventType/:eventId
// @access  Protected (Student, Staff, TA, Professor)
export const removeFromFavorites = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const userId = req.user.id;

    // Validate and convert eventId to ObjectId
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const eventObjectId = new mongoose.Types.ObjectId(eventId);

    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Remove from favorites
    user.favorites = user.favorites.filter(
      fav => !(fav.eventId && fav.eventId.toString() === eventObjectId.toString() && fav.eventType === eventType)
    );

    await user.save();

    res.json({
      success: true,
      message: 'Event removed from favorites',
      data: { favorites: user.favorites }
    });

  } catch (error) {
    console.error('Remove from favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get user's favorite events
// @route   GET /api/favorites
// @access  Protected (Student, Staff, TA, Professor)
export const getFavorites = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user without populate (we'll manually fetch events)
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Organize favorites by event type
    const favorites = {
      bazaars: [],
      trips: [],
      workshops: [],
      conferences: []
    };

    // Manually fetch each event based on its model type
    for (const fav of user.favorites) {
      if (!fav.eventId) continue;

      try {
        const eventModelInfo = getEventModel(fav.eventType);
        if (!eventModelInfo) continue;

        const event = await eventModelInfo.Model.findById(fav.eventId)
          .select('name location startDateTime endDateTime shortDescription price capacity registrationDeadline facultyResponsible');

        if (event) {
          const eventData = {
            ...event.toObject(),
            savedAt: fav.savedAt
          };

          switch (fav.eventType) {
            case 'bazaar':
              favorites.bazaars.push(eventData);
              break;
            case 'trip':
              favorites.trips.push(eventData);
              break;
            case 'workshop':
              favorites.workshops.push(eventData);
              break;
            case 'conference':
              favorites.conferences.push(eventData);
              break;
          }
        }
      } catch (err) {
        console.error(`Error fetching ${fav.eventType} ${fav.eventId}:`, err);
        // Skip this favorite if event not found
      }
    }

    console.log('Returning favorites:', JSON.stringify({
      bazaarCount: favorites.bazaars.length,
      tripCount: favorites.trips.length,
      workshopCount: favorites.workshops.length,
      conferenceCount: favorites.conferences.length,
      bazaars: favorites.bazaars.map(b => ({ id: b._id, name: b.name })),
      trips: favorites.trips.map(t => ({ id: t._id, name: t.name })),
      workshops: favorites.workshops.map(w => ({ id: w._id, name: w.name })),
      conferences: favorites.conferences.map(c => ({ id: c._id, name: c.name }))
    }));

    res.json({
      success: true,
      data: favorites
    });

  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Check if event is favorited
// @route   GET /api/favorites/check/:eventType/:eventId
// @access  Protected (Student, Staff, TA, Professor)
export const checkFavorite = async (req, res) => {
  try {
    const { eventType, eventId } = req.params;
    const userId = req.user.id;

    // Validate and convert eventId to ObjectId
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const eventObjectId = new mongoose.Types.ObjectId(eventId);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isFavorited = user.favorites.some(
      fav => fav.eventId && fav.eventId.toString() === eventObjectId.toString() && fav.eventType === eventType
    );

    res.json({
      success: true,
      data: { isFavorited }
    });

  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

