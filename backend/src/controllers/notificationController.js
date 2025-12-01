import Notification from '../models/Notification.js';
import User from '../models/User.js';

// @desc    Get notifications for logged-in user
// @route   GET /api/notifications
// @access  Protected (All authenticated users)
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { unreadOnly } = req.query;

    const query = { recipient: userId };
    if (unreadOnly === 'true') {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .populate('relatedWorkshop', 'name status')
      .sort({ createdAt: -1 })
      .limit(50); // Limit to last 50 notifications

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      isRead: false
    });

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount
      }
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Protected
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOne({
      _id: id,
      recipient: userId
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    notification.isRead = true;
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification
    });

  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/mark-all-read
// @access  Protected
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });

  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Protected
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findOneAndDelete({
      _id: id,
      recipient: userId
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted'
    });

  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Helper function to create notifications (can be called from other controllers)
export const createNotification = async (recipientId, type, title, message, relatedData = {}) => {
  try {
    const user = await User.findById(recipientId);
    if (!user) {
      console.error('Recipient user not found:', recipientId);
      return null;
    }

    const notificationData = {
      recipient: recipientId,
      recipientRole: user.userType,
      type: type,
      title: title,
      message: message
    };

    // Support for legacy workshop-specific notifications
    if (relatedData.workshopId) {
      notificationData.relatedWorkshop = relatedData.workshopId;
    }

    // Support for generic event notifications
    if (relatedData.eventType && relatedData.eventId) {
      notificationData.relatedEvent = {
        eventType: relatedData.eventType,
        eventId: relatedData.eventId
      };
    }

    const notification = await Notification.create(notificationData);
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
    return null;
  }
};

// Helper function to notify all Events Office users
export const notifyEventsOffice = async (type, title, message, relatedData = {}) => {
  try {
    const eventsOfficeUsers = await User.find({ userType: 'EventsOffice' });
    
    const notifications = await Promise.all(
      eventsOfficeUsers.map(user => 
        createNotification(user._id, type, title, message, relatedData)
      )
    );

    return notifications.filter(n => n !== null);
  } catch (error) {
    console.error('Notify events office error:', error);
    return [];
  }
};

// Helper function to notify all GUC users (Students, Staff, TAs, Professors)
export const notifyAllGUCUsers = async (type, title, message, relatedData = {}) => {
  try {
    const gucUsers = await User.find({
      userType: { $in: ['Student', 'Staff', 'TeacherAssistant', 'Professor'] },
      isVerified: true,
      isActive: true,
      isBlocked: false
    });
    
    const notifications = await Promise.all(
      gucUsers.map(user => 
        createNotification(user._id, type, title, message, relatedData)
      )
    );

    console.log(`Sent ${notifications.filter(n => n !== null).length} notifications to GUC users`);
    return notifications.filter(n => n !== null);
  } catch (error) {
    console.error('Notify all GUC users error:', error);
    return [];
  }
};

// Helper function to notify users registered for a specific event
export const notifyEventParticipants = async (eventType, eventId, type, title, message) => {
  try {
    let participantUserIds = [];
    
    // Get participants based on event type
    if (eventType === 'workshop') {
      const Workshop = (await import('../models/Workshop.js')).default;
      const event = await Workshop.findById(eventId);
      if (event && event.registrations) {
        participantUserIds = event.registrations
          .filter(reg => reg.userId)
          .map(reg => reg.userId.toString());
      }
    } else if (eventType === 'trip') {
      const Trip = (await import('../models/Trip.js')).default;
      const event = await Trip.findById(eventId);
      if (event && event.registrations) {
        participantUserIds = event.registrations
          .filter(reg => reg.userId)
          .map(reg => reg.userId.toString());
      }
    }

    // Create notifications for all participants
    const notifications = await Promise.all(
      participantUserIds.map(userId => 
        createNotification(userId, type, title, message, {
          eventType,
          eventId
        })
      )
    );

    console.log(`Sent ${notifications.filter(n => n !== null).length} event reminders`);
    return notifications.filter(n => n !== null);
  } catch (error) {
    console.error('Notify event participants error:', error);
    return [];
  }
};

