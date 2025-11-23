import Notification from '../models/Notification.js';

// Get notifications for the logged in user/role
export const getNotifications = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const role = req.user.userType;
    const userId = req.user._id;

    const notifications = await Notification.find({
      $or: [
        { recipientRole: role },
        { recipientUser: userId }
      ]
    }).sort({ createdAt: -1 }).limit(100);

    res.json({ success: true, data: { notifications } });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const markAsRead = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { id } = req.params;
    const notification = await Notification.findById(id);
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });

    // Only recipient role or recipient user or Admin can mark
    if (notification.recipientUser && notification.recipientUser.toString() !== req.user._id.toString() && req.user.userType !== 'Admin' && notification.recipientRole !== req.user.userType) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    notification.read = true;
    await notification.save();

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Send a notification to specified recipients
export const sendNotification = async (title, message, recipientRole, recipientUser = null) => {
  try {
    const notification = new Notification({
      title,
      message,
      recipientRole,
      recipientUser
    });
    
    await notification.save();
    return notification;
  } catch (error) {
    console.error('Send notification error:', error);
    throw error;
  }
};
