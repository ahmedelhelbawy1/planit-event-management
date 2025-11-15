import mongoose from 'mongoose';

const gymSessionSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: function(v) {
        return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
      },
      message: 'Time must be in HH:MM format (24-hour)'
    }
  },
  duration: {
    type: Number,
    required: true,
    min: 15,
    max: 180
  },
  type: {
    type: String,
    required: true,
    enum: ['yoga', 'pilates', 'aerobics', 'Zumba', 'cross circuit', 'kick-boxing']
  },
  maxParticipants: {
    type: Number,
    required: true,
    min: 1,
    max: 50
  },
  accessControl: {
    isRestricted: {
      type: Boolean,
      default: false
    },
    allowedUserTypes: [{
      type: String,
      enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'Vendor']
    }]
  },
  status: {
    type: String,
    enum: ['scheduled', 'canceled'],
    default: 'scheduled'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  registrationDeadline: {
    type: Date,
    required: true
  },
  registrations: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    studentStaffId: {
      type: String,
      required: true,
      trim: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }]
}, { timestamps: true });

// Add virtual for startDateTime (combining date and time)
gymSessionSchema.virtual('startDateTime').get(function() {
  if (this.date && this.time) {
    const [hours, minutes] = this.time.split(':');
    const startDateTime = new Date(this.date);
    startDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return startDateTime;
  }
  return null;
});

// Add virtual for endDateTime (startDateTime + duration)
gymSessionSchema.virtual('endDateTime').get(function() {
  if (this.startDateTime) {
    const endDateTime = new Date(this.startDateTime);
    endDateTime.setMinutes(endDateTime.getMinutes() + this.duration);
    return endDateTime;
  }
  return null;
});

// Ensure virtual fields are serialized
gymSessionSchema.set('toJSON', { virtuals: true });
gymSessionSchema.set('toObject', { virtuals: true });

// Method to check if a user can register for this gym session
gymSessionSchema.methods.canUserRegister = function(userType) {
  // If access is not restricted, all users can register
  if (!this.accessControl.isRestricted) {
    return true;
  }
  
  // If restricted, check if user type is in allowed list
  return this.accessControl.allowedUserTypes.includes(userType);
};

const GymSession = mongoose.model('GymSession', gymSessionSchema);

export default GymSession;
