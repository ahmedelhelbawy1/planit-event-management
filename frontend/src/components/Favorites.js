import React, { useEffect, useState } from 'react';
import { eventAPI } from '../services/api';
import './Favorites.css';

const Favorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const resp = await eventAPI.getFavorites(token);
      setFavorites(resp.data.favorites || []);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load favorites' });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (eventType, id) => {
    try {
      const token = localStorage.getItem('token');
      await eventAPI.removeFavorite(eventType, id, token);
      setFavorites(prev => prev.filter(f => !(f.event && f.event._id === id && f.eventType === eventType)));
      setMessage({ type: 'success', text: 'Removed from favorites' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to remove favorite' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  if (loading) return <div className="favorites-page"><h2>Favorites</h2><p>Loading...</p></div>;

  return (
    <div className="favorites-page">
      <h2>Favorites</h2>
      {message.text && <div className={`message ${message.type}`}>{message.text}</div>}
      {favorites.length === 0 ? (
        <p>No favorites yet. Add events to your favorites to see them here.</p>
      ) : (
        <div className="favorites-list">
          {favorites.map((fav) => (
            <div key={`${fav.eventType}-${fav.event?._id || ''}`} className="favorite-card">
              <div className="fav-header">
                <h3>{fav.event?.name || (fav.event?.type ? `${fav.event.type} Session` : 'Event')}</h3>
                <button className="remove-fav" onClick={() => handleRemove(fav.eventType, fav.event?._id || fav.event)}>
                  Remove
                </button>
              </div>
              <div className="fav-body">
                {fav.event && (
                  <>
                    {fav.event.location && <p><strong>Location:</strong> {fav.event.location}</p>}
                    {fav.event.startDateTime && <p><strong>Start:</strong> {new Date(fav.event.startDateTime).toLocaleString()}</p>}
                    {fav.event.shortDescription && <p>{fav.event.shortDescription}</p>}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
