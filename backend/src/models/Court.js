import mongoose from 'mongoose';

const courtSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['Basketball', 'Tennis', 'Football'],
    required: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  capacity: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    trim: true
  },
  facilities: [String],
  // Fixed time slots that are available every day
  timeSlots: [{
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    }
  }]
}, {
  timestamps: true
});

// Index for efficient queries
courtSchema.index({ type: 1 });

const Court = mongoose.model('Court', courtSchema);

export default Court;

