import React, { useEffect, useState } from 'react';
import { notificationsAPI } from '../services/api';
import './NotificationsPage.css';

const NotificationsPage = ({ user }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await notificationsAPI.getNotifications(token);
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await notificationsAPI.markAsRead(id, token);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  return (
    <div className="notifications-page" style={{ padding: '16px' }}>
      <h2>Notifications</h2>
      {loading && <div>Loading...</div>}
      {!loading && notifications.length === 0 && <div>No notifications</div>}
      <div style={{ marginTop: '12px' }}>
        <div className="notifications-list">
          {notifications.map(n => (
            <div key={n._id} className={`notification-row ${!n.read ? 'unread' : ''}`}>
              <div>
                <div style={{ fontWeight: 600 }}>{n.type === 'workshop-submission' ? `Workshop submitted: ${n.payload?.name || 'Untitled'}` : n.type}</div>
                <div className="meta">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              <div className="notification-actions">
                {!n.read && <button className="btn" onClick={() => markRead(n._id)}>Mark as read</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;
