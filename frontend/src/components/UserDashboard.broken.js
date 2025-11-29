import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Grid,
  Tab,
  Tabs,
  Paper,
  TextField,
  MenuItem,
  Alert,
  Snackbar,
  CircularProgress,
  Stack,
  Typography,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EventIcon from '@mui/icons-material/Event';
import FavoriteIcon from '@mui/icons-material/Favorite';
import StorefrontIcon from '@mui/icons-material/Storefront';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import RedeemIcon from '@mui/icons-material/Redeem';
import SportsBasketballIcon from '@mui/icons-material/SportsBasketball';
import AssignmentIcon from '@mui/icons-material/Assignment';

import { eventAPI, favoritesAPI, paymentAPI } from '../services/api';
import PageHeader from './shared/PageHeader';
import EventCard from './shared/EventCard';
import EmptyState from './shared/EmptyState';
import GymCalendar from './GymCalendar';
import BazaarDetailsModal from './BazaarDetailsModal';
import BoothDetailsModal from './BoothDetailsModal';
import CourtsView from './CourtsView';
import MyRegistrations from './MyRegistrations';
import Notifications from './Notifications';
import LoyaltyPartners from './LoyaltyPartners';
import VendorPolls from './VendorPolls';

const UserDashboard = ({ user }) => {
  const [events, setEvents] = useState({
    bazaars: [],
    trips: [],
    workshops: [],
    conferences: [],
  });
  const [platformBooths, setPlatformBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('events');
  const [searchTerm, setSearchTerm] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [registeringFor, setRegisteringFor] = useState(null);
  const [registrationData, setRegistrationData] = useState({
    name: '',
    email: '',
    studentStaffId: '',
  });
  const [registeringLoading, setRegisteringLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedBazaar, setSelectedBazaar] = useState(null);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [favorites, setFavorites] = useState({
    bazaars: [],
    trips: [],
    workshops: [],
    conferences: [],
  });
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [wallet, setWallet] = useState({ balance: 0, transactions: [] });
  const [paymentMethod, setPaymentMethod] = useState('stripe');

  const isAcademicUser =
    user &&
    (user.userType === 'Student' ||
      user.userType === 'Staff' ||
      user.userType === 'TeacherAssistant' ||
      user.userType === 'Professor');

  useEffect(() => {
    loadPublicEvents();
    loadPlatformBooths();
    if (user) {
      loadFavorites();
      loadWallet();
      setRegistrationData({
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email || '',
        studentStaffId: user.username || '',
      });
    }
  }, [user]);

  const loadPublicEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await eventAPI.getAllEvents(token);
          const now = new Date();
          const filteredData = {
            bazaars: (response.data.bazaars || []).filter((event) => new Date(event.endDateTime) >= now),
            trips: (response.data.trips || []).filter((event) => new Date(event.endDateTime) >= now),
            workshops: (response.data.workshops || []).filter((event) => new Date(event.endDateTime) >= now),
            conferences: (response.data.conferences || []).filter((event) => new Date(event.endDateTime) >= now),
          };
          setEvents(filteredData);
        } catch (error) {
          setEvents({ bazaars: [], trips: [], workshops: [], conferences: [] });
        }
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPlatformBooths = async () => {
    try {
      const response = await eventAPI.getAcceptedPlatformBooths();
      setPlatformBooths(response.data.booths || []);
    } catch (error) {
      console.error('Error loading platform booths:', error);
    }
  };

  const loadFavorites = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await favoritesAPI.getFavorites(token);
        const now = new Date();
        const filteredFavorites = {};
        Object.keys(response.data).forEach((key) => {
          filteredFavorites[key] = (response.data[key] || []).filter(
            (event) => event && new Date(event.endDateTime) >= now
          );
        });
        setFavorites(filteredFavorites);
        const ids = new Set();
        Object.values(filteredFavorites)
          .flat()
          .forEach((event) => ids.add(event._id));
        setFavoriteIds(ids);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const loadWallet = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const response = await paymentAPI.getWallet(token);
        if (response.success) {
          setWallet(response.data);
        }
      }
    } catch (error) {
      console.error('Error loading wallet:', error);
    }
  };

  const handleToggleFavorite = async (eventType, eventId) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        showMessage('error', 'Please login to save favorites');
        return;
      }
      const isFavorited = favoriteIds.has(eventId);
      if (isFavorited) {
        await favoritesAPI.removeFromFavorites(eventType, eventId, token);
        showMessage('success', 'Removed from favorites');
      } else {
        await favoritesAPI.addToFavorites(eventType, eventId, token);
        showMessage('success', 'Added to favorites');
      }
      await loadFavorites();
    } catch (error) {
      showMessage('error', error.message || 'Failed to update favorites');
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
  };

  const handleCloseMessage = () => {
    setMessage({ type: '', text: '' });
  };

  const getEventStatus = (event) => {
    const now = new Date();
    const startDate = new Date(event.startDateTime);
    const endDate = new Date(event.endDateTime);
    const regDeadline = new Date(event.registrationDeadline);

    if (now < regDeadline) {
      return { status: 'registration-open', text: 'Registration Open' };
    } else if (now >= startDate && now <= endDate) {
      return { status: 'ongoing', text: 'Ongoing' };
    } else if (now > endDate) {
      return { status: 'ended', text: 'Ended' };
    } else {
      return { status: 'registration-closed', text: 'Registration Closed' };
    }
  };

  const filterAndSortEvents = (eventList) => {
    let filtered = eventList.filter((event) => {
      if (!searchTerm.trim()) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        event.name?.toLowerCase().includes(searchLower) ||
        event.shortDescription?.toLowerCase().includes(searchLower) ||
        event.location?.toLowerCase().includes(searchLower)
      );
    });

    if (sortBy === 'date-asc') {
      filtered.sort((a, b) => new Date(a.startDateTime) - new Date(b.startDateTime));
    } else if (sortBy === 'date-desc') {
      filtered.sort((a, b) => new Date(b.startDateTime) - new Date(a.startDateTime));
    } else if (sortBy === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'name-desc') {
      filtered.sort((a, b) => b.name.localeCompare(a.name));
    }

    return filtered;
  };

  const handleRegisterClick = (event, type) => {
    const status = getEventStatus(event);
    if (status.status !== 'registration-open') {
      showMessage('error', 'Registration is not open for this event');
      return;
    }
    setRegisteringFor({ event, type });
  };

  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();
    if (!registrationData.name || !registrationData.email || !registrationData.studentStaffId) {
      showMessage('error', 'All fields are required');
      return;
    }

    setRegisteringLoading(true);
    try {
      const token = localStorage.getItem('token');
      const event = registeringFor.event;
      const eventType = registeringFor.type;
      const price = eventType === 'trip' ? event.price : event.requiredBudget || 0;

      if (price > 0) {
        if (paymentMethod === 'wallet') {
          if (wallet.balance < price) {
            showMessage('error', `Insufficient wallet balance. You have ${wallet.balance} EGP but need ${price} EGP.`);
            setRegisteringLoading(false);
            return;
          }
          const response = await paymentAPI.payFromWallet(event._id, eventType, registrationData, token);
          showMessage('success', response.message || 'Payment successful! You are registered.');
          setRegisteringFor(null);
          await loadWallet();
          await loadPublicEvents();
        } else {
          const response = await paymentAPI.createCheckoutSession(event._id, eventType, registrationData, token);
          if (response.success && response.data.url) {
            window.location.href = response.data.url;
          } else {
            throw new Error('Failed to create payment session');
          }
        }
      } else {
        if (eventType === 'workshop') {
          await eventAPI.registerForWorkshop(event._id, registrationData, token);
        } else if (eventType === 'trip') {
          await eventAPI.registerForTrip(event._id, registrationData, token);
        }
        showMessage('success', `Successfully registered for ${event.name}!`);
        setRegisteringFor(null);
      }
    } catch (error) {
      showMessage('error', error.message || 'Failed to register');
    } finally {
      setRegisteringLoading(false);
    }
  };

  const renderEvents = () => {
    const allEvents = [];
    if (eventTypeFilter === 'all' || eventTypeFilter === 'bazaars') {
      events.bazaars.forEach((event) => allEvents.push({ ...event, type: 'bazaar' }));
    }
    if (eventTypeFilter === 'all' || eventTypeFilter === 'trips') {
      events.trips.forEach((event) => allEvents.push({ ...event, type: 'trip' }));
    }
    if (eventTypeFilter === 'all' || eventTypeFilter === 'workshops') {
      events.workshops.forEach((event) => allEvents.push({ ...event, type: 'workshop' }));
    }
    if (eventTypeFilter === 'all' || eventTypeFilter === 'conferences') {
      events.conferences.forEach((event) => allEvents.push({ ...event, type: 'conference' }));
    }

    const filtered = filterAndSortEvents(allEvents);

    if (filtered.length === 0) {
      return (
        <EmptyState
          icon={EventIcon}
          title="No Events Found"
          description={searchTerm ? 'Try adjusting your search or filters' : 'No events available at the moment'}
        />
      );
    }

    return (
      <Grid container spacing={3}>
        {filtered.map((event) => {
          const status = getEventStatus(event);
          return (
            <Grid item xs={12} sm={6} lg={4} key={event._id}>
              <EventCard
                event={event}
                eventType={event.type}
                status={status}
                isFavorited={favoriteIds.has(event._id)}
                onToggleFavorite={
                  isAcademicUser ? () => handleToggleFavorite(event.type, event._id) : null
                }
                onRegister={
                  isAcademicUser && status.status === 'registration-open'
                    ? () => handleRegisterClick(event, event.type)
                    : null
                }
                onClick={event.type === 'bazaar' ? () => setSelectedBazaar(event) : null}
                showFavorite={isAcademicUser}
                showRegister={isAcademicUser}
              />
            </Grid>
          );
        })}
      </Grid>
    );
  };

  const renderFavorites = () => {
    const allFavorites = [
      ...favorites.bazaars.map((e) => ({ ...e, type: 'bazaar' })),
      ...favorites.trips.map((e) => ({ ...e, type: 'trip' })),
      ...favorites.workshops.map((e) => ({ ...e, type: 'workshop' })),
      ...favorites.conferences.map((e) => ({ ...e, type: 'conference' })),
    ];

    if (allFavorites.length === 0) {
      return (
        <EmptyState
          icon={FavoriteIcon}
          title="No Favorites Yet"
          description="Start adding events to your favorites to see them here"
          actionLabel="Browse Events"
          onAction={() => setActiveTab('events')}
        />
      );
    }

    return (
      <Grid container spacing={3}>
        {allFavorites.map((event) => {
          const status = getEventStatus(event);
          return (
            <Grid item xs={12} sm={6} lg={4} key={event._id}>
              <EventCard
                event={event}
                eventType={event.type}
                status={status}
                isFavorited={true}
                onToggleFavorite={() => handleToggleFavorite(event.type, event._id)}
                onRegister={
                  status.status === 'registration-open' ? () => handleRegisterClick(event, event.type) : null
                }
                onClick={event.type === 'bazaar' ? () => setSelectedBazaar(event) : null}
              />
            </Grid>
          );
        })}
      </Grid>
    );
  };

  const tabs = [
    { value: 'events', label: 'All Events', icon: <EventIcon /> },
    ...(isAcademicUser
      ? [
          { value: 'my-registrations', label: 'My Registrations', icon: <AssignmentIcon /> },
          { value: 'favorites', label: 'Favorites', icon: <FavoriteIcon /> },
        ]
      : []),
    { value: 'platform-booths', label: 'Platform Booths', icon: <StorefrontIcon /> },
    { value: 'gym-calendar', label: 'Gym Calendar', icon: <FitnessCenterIcon /> },
    { value: 'vendor-polls', label: 'Vendor Polls', icon: <HowToVoteIcon /> },
    { value: 'loyalty-partners', label: 'Loyalty Partners', icon: <RedeemIcon /> },
    ...(user && user.userType === 'Student' ? [{ value: 'courts', label: 'Courts', icon: <SportsBasketballIcon /> }] : []),
  ];

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <PageHeader
        title={`Welcome, ${user.firstName || user.companyName || user.username}!`}
        subtitle="Explore events, manage registrations, and stay connected with the GUC community"
        actions={<Notifications />}
      />

      <Paper elevation={0} sx={{ mb: 4, borderRadius: 3, border: '1px solid rgba(92,106,196,0.2)' }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2 }}
        >
          {tabs.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} icon={tab.icon} iconPosition="start" />
          ))}
        </Tabs>
      </Paper>

      {message.text && (
        <Snackbar open={!!message.text} autoHideDuration={5000} onClose={handleCloseMessage}>
          <Alert onClose={handleCloseMessage} severity={message.type === 'error' ? 'error' : 'success'} sx={{ width: '100%' }}>
            {message.text}
          </Alert>
        </Snackbar>
      )}

      {activeTab === 'events' && (
        <Box>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 4 }}>
            <TextField
              fullWidth
              placeholder="Search events by name, description, or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              select
              value={eventTypeFilter}
              onChange={(e) => setEventTypeFilter(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="all">All Types</MenuItem>
              <MenuItem value="bazaars">Bazaars</MenuItem>
              <MenuItem value="trips">Trips</MenuItem>
              <MenuItem value="workshops">Workshops</MenuItem>
              <MenuItem value="conferences">Conferences</MenuItem>
            </TextField>
            <TextField select value={sortBy} onChange={(e) => setSortBy(e.target.value)} sx={{ minWidth: 180 }}>
              <MenuItem value="date-desc">Newest First</MenuItem>
              <MenuItem value="date-asc">Oldest First</MenuItem>
              <MenuItem value="name-asc">Name A-Z</MenuItem>
              <MenuItem value="name-desc">Name Z-A</MenuItem>
            </TextField>
          </Stack>
          {renderEvents()}
        </Box>
      )}

      {activeTab === 'favorites' && renderFavorites()}
      {activeTab === 'my-registrations' && <MyRegistrations />}
      {activeTab === 'platform-booths' && (
        <Box>
          <Typography variant="h6" gutterBottom>
            Platform Booths
          </Typography>
          {/* Platform booths rendering - simplified for now */}
          <EmptyState
            icon={StorefrontIcon}
            title="Platform Booths"
            description="Browse vendor booths on the GUC platform"
          />
        </Box>
      )}
      {activeTab === 'gym-calendar' && <GymCalendar />}
      {activeTab === 'vendor-polls' && <VendorPolls user={user} />}
      {activeTab === 'loyalty-partners' && <LoyaltyPartners user={user} />}
      {activeTab === 'courts' && <CourtsView />}

      {selectedBazaar && <BazaarDetailsModal bazaar={selectedBazaar} onClose={() => setSelectedBazaar(null)} />}
      {selectedBooth && <BoothDetailsModal booth={selectedBooth} onClose={() => setSelectedBooth(null)} />}
    </Container>
  );
};

export default UserDashboard;

