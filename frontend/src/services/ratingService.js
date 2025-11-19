import api from './api';

const RATINGS_API = '/ratings';

export const submitRating = async (eventType, eventId, rating, comment = '') => {
  try {
    const url = `${RATINGS_API}/${eventType}/${eventId}`;
    console.log('Submitting rating to:', url, { rating, comment });

    const response = await api.post(url, {
      rating,
      comment,
    });

    console.log('Rating submission response:', response.data);
    return response.data;

  } catch (error) {
    console.error('Error submitting rating:', error?.response?.data || error.message);
    throw error;
  }
};


export const getEventRatings = async (eventType, eventId, page = 1, limit = 10) => {
  try {
    const response = await api.get(`${RATINGS_API}/${eventType}/${eventId}`, {
      params: { page, limit }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching event ratings:', error);
    throw error;
  }
};

export const getUserRating = async (eventType, eventId) => {
  try {
    const response = await api.get(`${RATINGS_API}/user-rating/${eventType}/${eventId}`);
    return response.data;
  } catch (error) {
    // If no rating exists, return null instead of throwing error
    if (error.response && error.response.status === 404) {
      return { data: null };
    }
    console.error('Error fetching user rating:', error);
    throw error;
  }
};
