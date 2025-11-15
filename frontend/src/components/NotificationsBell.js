import React, { useEffect, useState, useRef } from 'react';
import { notificationsAPI } from '../services/api';
import { connectSocket } from '../services/socket';
import './NotificationsBell.css';
import { useNavigate } from 'react-router-dom';

const BellIcon = ({ className }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M13.73 21a2 2 0 01-3.46 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

const NotificationsBell = ({ user }) => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    if (user && (user.userType === 'EventsOffice' || user.userType === 'Admin')) {
      fetchNotifications();
    }
  }, [user]);

  // Connect socket and listen for real-time notifications
  useEffect(() => {
    if (!user) return;
    const sock = connectSocket(user);
    if (!sock) return;

    const handler = (notif) => {
      setNotifications(prev => [notif, ...(prev || [])]);
    };

    sock.on('notification', handler);
    return () => {
      try { sock.off('notification', handler); } catch (e) {}
    };
  }, [user]);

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

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleItemClick = async (notif) => {
    try {
      const token = localStorage.getItem('token');
      await notificationsAPI.markAsRead(notif._id, token);
      setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, read: true } : n));
      navigate('/notifications');
      setOpen(false);
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  if (!user || (user.userType !== 'EventsOffice' && user.userType !== 'Admin')) return null;

  return (
    <div className="notifications-bell" ref={ref}>
      <button className="btn-icon nav-bell" aria-label="Notifications" title="Notifications" onClick={() => setOpen(!open)}>
        <BellIcon />
        {unreadCount > 0 && (
          <span className="badge" aria-hidden>{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notifications-dropdown card">
          <div className="dropdown-header">
            <strong>Notifications</strong>
            <button className="btn-link" onClick={fetchNotifications}>Refresh</button>
          </div>
          {loading && <div className="dropdown-loading">Loading...</div>}
          {!loading && notifications.length === 0 && <div className="dropdown-empty">No notifications</div>}
          {!loading && notifications.map(n => (
            <div key={n._id} onClick={() => handleItemClick(n)} className={`notification-item ${n.read ? '' : 'unread'}`}>
              <div className="notification-content">{n.type === 'workshop-submission' ? `New workshop: ${n.payload?.name || 'Untitled'}` : (n.payload?.message || n.type)}</div>
              <div className="notification-meta">{new Date(n.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsBell;
