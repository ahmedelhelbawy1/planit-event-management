import React, { useMemo, useState, useEffect } from 'react';
import { eventAPI } from '../services/api';
import './GymCalendar.css';

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);
const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

const getMonthMatrix = (current) => {
  const start = startOfMonth(current);
  const end = endOfMonth(current);

  const startWeekday = start.getDay(); // 0=Sun
  const daysInMonth = end.getDate();

  const cells = [];
  // Leading blanks
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  // Month days
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(current.getFullYear(), current.getMonth(), d));
  // Trailing blanks to complete weeks
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailing; i++) cells.push(null);

  // Chunk into weeks
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
};

const sameYMD = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const GymCalendar = ({ user }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const resp = await eventAPI.getGymSessions(token || undefined);
      // Expect resp.data.gymSessions
      setSessions(resp?.data?.gymSessions || []);
    } catch (e) {
      setError('Failed to load gym sessions');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const weeks = useMemo(() => getMonthMatrix(currentMonth), [currentMonth]);

  const sessionsByDay = useMemo(() => {
    const map = new Map();
    sessions.forEach((s) => {
      // Combine date + time into a Date for sorting/day matching
      try {
        const d = new Date(s.date);
        if (s.time) {
          const [hh, mm] = s.time.split(':');
          d.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);
        }
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ ...s, _dt: d });
      } catch (_) {}
    });
    // Sort sessions per day by time
    for (const list of map.values()) list.sort((a, b) => a._dt - b._dt);
    return map;
  }, [sessions]);

  const monthLabel = useMemo(() => currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' }), [currentMonth]);

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  const today = new Date();

  const handleDateClick = (day, daySessions) => {
    if (daySessions.length > 0) {
      // Get fresh session data from the sessions state
      const freshSessions = daySessions.map(ds => {
        const fresh = sessions.find(s => s._id === ds._id);
        return fresh || ds;
      });
      setSelectedDate({ day, sessions: freshSessions });
      setShowModal(true);
    }
  };

  const handleRegister = async (sessionId) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.registerForGymSession(sessionId, token);
      showMessage('success', 'Successfully registered for gym session!');
      await loadSessions();
      // Keep modal open to show updated state
    } catch (error) {
      showMessage('error', error.message || 'Failed to register for gym session');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRegistration = async (sessionId) => {
    if (!window.confirm('Are you sure you want to cancel your registration?')) {
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await eventAPI.cancelGymSessionRegistration(sessionId, token);
      showMessage('success', 'Successfully cancelled gym session registration');
      await loadSessions();
      // Keep modal open to show updated state
    } catch (error) {
      showMessage('error', error.message || 'Failed to cancel registration');
    } finally {
      setActionLoading(false);
    }
  };

  const isUserRegistered = (session) => {
    if (!user || !session.registeredUsers) return false;
    const userId = user._id || user.id;
    // registeredUsers is an array of ObjectIds (strings)
    return session.registeredUsers.some(u => {
      const regUserId = typeof u === 'object' ? (u._id || u.id) : u;
      return regUserId.toString() === userId.toString();
    });
  };

  const isFull = (session) => {
    return session.registeredUsers && session.registeredUsers.length >= session.maxParticipants;
  };

  const isPast = (session) => {
    const sessionDate = new Date(session.date);
    const [hours, minutes] = session.time.split(':');
    sessionDate.setHours(parseInt(hours), parseInt(minutes));
    return sessionDate < new Date();
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="gym-calendar">
      <div className="calendar-header">
        <button className="nav" onClick={prevMonth} aria-label="Previous month">‹</button>
        <h2 className="month-label">{monthLabel}</h2>
        <button className="nav" onClick={nextMonth} aria-label="Next month">›</button>
      </div>

      {message.text && (
        <div className={`calendar-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="calendar-loading">Loading gym sessions…</div>
      ) : error ? (
        <div className="calendar-error">{error}</div>
      ) : (
        <div className="calendar-grid">
          <div className="weekday">Sun</div>
          <div className="weekday">Mon</div>
          <div className="weekday">Tue</div>
          <div className="weekday">Wed</div>
          <div className="weekday">Thu</div>
          <div className="weekday">Fri</div>
          <div className="weekday">Sat</div>

          {weeks.map((week, wIdx) => (
            <React.Fragment key={wIdx}>
              {week.map((day, dIdx) => {
                if (!day) return <div key={`${wIdx}-${dIdx}`} className="day-cell empty" />;
                const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
                const daySessions = sessionsByDay.get(key) || [];
                const isToday = sameYMD(day, today);
                const inCurrentMonth = day.getMonth() === currentMonth.getMonth();
                return (
                  <div 
                    key={`${wIdx}-${dIdx}`} 
                    className={`day-cell ${inCurrentMonth ? '' : 'faded'} ${isToday ? 'today' : ''} ${daySessions.length > 0 ? 'has-sessions' : ''}`}
                    onClick={() => handleDateClick(day, daySessions)}
                    style={{ cursor: daySessions.length > 0 ? 'pointer' : 'default' }}
                  >
                    <div className="date-number">{day.getDate()}</div>
                    <div className="session-list">
                      {daySessions.slice(0, 3).map((s) => (
                        <div key={s._id} className="session-pill" title={`${s.type} • ${s.time}`}>
                          <span className="pill-type">{s.type}</span>
                          {s.time && <span className="pill-time">{s.time}</span>}
                        </div>
                      ))}
                      {daySessions.length > 3 && (
                        <div className="more-pill">+{daySessions.length - 3} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Session Details Modal */}
      {showModal && selectedDate && (
        <div className="session-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="session-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                Gym Sessions - {selectedDate.day.toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  month: 'long', 
                  day: 'numeric', 
                  year: 'numeric' 
                })}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <div className="modal-body">
              {selectedDate.sessions.map((modalSession) => {
                // Get the most up-to-date session data from the sessions state
                const session = sessions.find(s => s._id === modalSession._id) || modalSession;
                const registered = isUserRegistered(session);
                const full = isFull(session);
                const past = isPast(session);
                const cancelled = session.status === 'cancelled';
                const availableSpots = session.maxParticipants - (session.registeredUsers?.length || 0);

                return (
                  <div key={session._id} className={`session-card ${cancelled ? 'cancelled' : ''}`}>
                    <div className="session-header">
                      <div className="session-type-icon">💪</div>
                      <div className="session-info">
                        <h4>{session.type}</h4>
                        <p className="session-time">{formatTime(session.time)} • {session.duration} min</p>
                      </div>
                      {cancelled && <span className="cancelled-badge">Cancelled</span>}
                    </div>

                    <div className="session-details">
                      <div className="detail-item">
                        <span className="detail-label">Available Spots:</span>
                        <span className={`detail-value ${availableSpots === 0 ? 'full' : ''}`}>
                          {availableSpots} / {session.maxParticipants}
                        </span>
                      </div>
                      {session.userRestrictions && session.userRestrictions.length > 0 && (
                        <div className="detail-item">
                          <span className="detail-label">Restricted to:</span>
                          <span className="detail-value">{session.userRestrictions.join(', ')}</span>
                        </div>
                      )}
                    </div>

                    <div className="session-actions">
                      {cancelled ? (
                        <p className="status-text">This session has been cancelled</p>
                      ) : past ? (
                        <p className="status-text">This session has ended</p>
                      ) : registered ? (
                        <button 
                          className="btn-cancel-registration"
                          onClick={() => handleCancelRegistration(session._id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? 'Processing...' : 'Cancel Registration'}
                        </button>
                      ) : full ? (
                        <p className="status-text full-text">Session is full</p>
                      ) : (
                        <button 
                          className="btn-register"
                          onClick={() => handleRegister(session._id)}
                          disabled={actionLoading}
                        >
                          {actionLoading ? 'Processing...' : 'Register Now'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GymCalendar;



