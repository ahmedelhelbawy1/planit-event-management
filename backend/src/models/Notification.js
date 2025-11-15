import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  recipientRole: { type: String, required: true }, // e.g. 'EventsOffice', 'Admin', or specific roles
  recipientUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  read: { type: Boolean, default: false },
}, { timestamps: true });

const Notification = mongoose.model('Notification', NotificationSchema);

export default Notification;
