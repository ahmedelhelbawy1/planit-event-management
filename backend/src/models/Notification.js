import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipientRole: {
    type: String,
    enum: ['Student', 'Staff', 'TeacherAssistant', 'Professor', 'EventsOffice', 'Admin', 'Vendor'],
    required: true
  },
  type: {
    type: String,
    enum: [
      'workshop_request', 
      'workshop_approved', 
      'workshop_rejected',
      'new_event',
      'event_reminder_24h',
      'event_reminder_1h',
      'loyalty_partner',
      'bazaar_application',
      'booth_application'
    ],
    required: true
  },
  title: {
    type: String,
    required: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    maxlength: 1000
  },
  relatedWorkshop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workshop'
  },
  relatedEvent: {
    eventType: {
      type: String,
      enum: ['workshop', 'trip', 'bazaar', 'conference', 'gymsession']
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId
    }
  },
  isRead: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;

