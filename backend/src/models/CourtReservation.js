import mongoose from 'mongoose';

const courtReservationSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  court: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Court',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'cancelled'],
    default: 'active'
  },
  cancelledAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
courtReservationSchema.index({ student: 1, status: 1 });
courtReservationSchema.index({ court: 1, date: 1, status: 1 });
courtReservationSchema.index({ date: 1, startTime: 1, endTime: 1, status: 1 });

// Prevent double booking
courtReservationSchema.index({ court: 1, date: 1, startTime: 1, endTime: 1, status: 1 }, { 
  unique: true,
  partialFilterExpression: { status: 'active' }
});

const CourtReservation = mongoose.model('CourtReservation', courtReservationSchema);

export default CourtReservation;

