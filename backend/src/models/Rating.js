// backend/src/models/Rating.js
console.log('DEBUG: Rating model loaded from', import.meta.url);
import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: ['Bazaar', 'Trip', 'Workshop', 'Conference', 'GymSession'],
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'eventType',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    userName: {
      type: String,
      required: true,
    },
    userRole: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate ratings from same user for same event
ratingSchema.index({ eventType: 1, eventId: 1, user: 1 }, { unique: true });

// 🔥 IMPORTANT:
// No getAverageRating here.
// No ratingSchema.post('save', ...) here.
// No ratingSchema.post('remove', ...) here.
// No ObjectId(...) usage at all.

const Rating = mongoose.model('Rating', ratingSchema);
export default Rating;
