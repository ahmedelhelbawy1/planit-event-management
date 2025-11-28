import React, { useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import HowToVoteOutlinedIcon from '@mui/icons-material/HowToVoteOutlined';
import RedeemOutlinedIcon from '@mui/icons-material/RedeemOutlined';
import StoreMallDirectoryOutlinedIcon from '@mui/icons-material/StoreMallDirectoryOutlined';
import FlightTakeoffOutlinedIcon from '@mui/icons-material/FlightTakeoffOutlined';
import MicOutlinedIcon from '@mui/icons-material/MicOutlined';
import FitnessCenterOutlinedIcon from '@mui/icons-material/FitnessCenterOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import CorporateFareOutlinedIcon from '@mui/icons-material/CorporateFareOutlined';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import Notifications from './Notifications';
import CreateBazaarForm from './CreateBazaarForm';
import CreateTripForm from './CreateTripForm';
import CreateConferenceForm from './CreateConferenceForm';
import CreateGymSessionForm from './CreateGymSessionForm';
import GymSessionManagement from './GymSessionManagement';
import ViewEvents from './ViewEvents';
import WorkshopManagement from './WorkshopManagement';
import VendorApplicationManagement from './VendorApplicationManagement';
import BoothApplicationManagement from './BoothApplicationManagement';
import EventManagement from './EventManagement';
import EventReports from './EventReports';
import ArchivedEvents from './ArchivedEvents';
import LoyaltyPartners from './LoyaltyPartners';
import VendorPollManagement from './VendorPollManagement';

const EventsDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const menuItems = useMemo(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard',
        Icon: DashboardOutlinedIcon,
        description: 'Overview of your events and quick actions',
      },
      {
        id: 'event-management',
        label: 'Event Management',
        Icon: TuneOutlinedIcon,
        description: 'Manage registrations, restrictions, and QR codes',
      },
      {
        id: 'reports',
        label: 'Event Reports',
        Icon: InsightsOutlinedIcon,
        description: 'View attendee and sales reports with advanced filtering',
      },
      {
        id: 'vendor-polls',
        label: 'Vendor Polls',
        Icon: HowToVoteOutlinedIcon,
        description: 'Collect vendor preferences and run polls',
      },
      {
        id: 'loyalty-partners',
        label: 'Loyalty Partners',
        Icon: RedeemOutlinedIcon,
        description: 'Browse vendors offering exclusive discounts',
      },
      {
        id: 'create-bazaar',
        label: 'Create Bazaar',
        Icon: StoreMallDirectoryOutlinedIcon,
        description: 'Create a new bazaar or career fair',
      },
      {
        id: 'create-trip',
        label: 'Create Trip',
        Icon: FlightTakeoffOutlinedIcon,
        description: 'Organize trips for students and staff',
      },
      {
        id: 'create-conference',
        label: 'Create Conference',
        Icon: MicOutlinedIcon,
        description: 'Set up conference events and seminars',
      },
      {
        id: 'create-gym-session',
        label: 'Create Gym Session',
        Icon: FitnessCenterOutlinedIcon,
        description: 'Schedule gym sessions and classes',
      },
      {
        id: 'view-gym-sessions',
        label: 'View Gym Sessions',
        Icon: CalendarMonthOutlinedIcon,
        description: 'Monitor active gym sessions',
      },
      {
        id: 'manage-workshops',
        label: 'Manage Workshops',
        Icon: SchoolOutlinedIcon,
        description: 'Review and approve workshop submissions',
      },
      {
        id: 'view-events',
        label: 'View All Events',
        Icon: EventAvailableOutlinedIcon,
        description: 'Browse and edit events across the platform',
      },
      {
        id: 'vendor-management',
        label: 'Vendor Applications',
        Icon: HandshakeOutlinedIcon,
        description: 'Review vendor applications for bazaars',
      },
      {
        id: 'booth-management',
        label: 'Booth Applications',
        Icon: CorporateFareOutlinedIcon,
        description: 'Manage platform booth requests',
      },
      {
        id: 'archived-events',
        label: 'Archived Events',
        Icon: ArchiveOutlinedIcon,
        description: 'View past and archived events',
      },
    ],
    []
  );

  const quickLaunchCards = [
    {
      id: 'event-management',
      title: 'Event Management',
      description: 'Export, restrict, and monitor events',
      Icon: TuneOutlinedIcon,
      accent: 'linear-gradient(135deg, #5C6AC4, #9C6ADE)',
    },
    {
      id: 'view-events',
      title: 'View All Events',
      description: 'Browse, update, and duplicate programs',
      Icon: EventAvailableOutlinedIcon,
      accent: 'linear-gradient(135deg, #4facfe, #00f2fe)',
    },
    {
      id: 'vendor-management',
      title: 'Vendor Applications',
      description: 'Screen and approve vendor partners',
      Icon: HandshakeOutlinedIcon,
      accent: 'linear-gradient(135deg, #f093fb, #f5576c)',
    },
    {
      id: 'booth-management',
      title: 'Booth Applications',
      description: 'Oversee platform booth logistics',
      Icon: CorporateFareOutlinedIcon,
      accent: 'linear-gradient(135deg, #fa709a, #fee140)',
    },
  ];

  const createEventCards = [
    {
      id: 'create-bazaar',
      title: 'Create Bazaar',
      description: 'Organize bazaars and career fairs for vendors',
      Icon: StoreMallDirectoryOutlinedIcon,
    },
    {
      id: 'create-trip',
      title: 'Create Trip',
      description: 'Plan inspiring trips for the community',
      Icon: FlightTakeoffOutlinedIcon,
    },
    {
      id: 'create-conference',
      title: 'Create Conference',
      description: 'Set up academic conferences and seminars',
      Icon: MicOutlinedIcon,
    },
    {
      id: 'create-gym-session',
      title: 'Create Gym Session',
      description: 'Schedule fitness classes and gym activities',
      Icon: FitnessCenterOutlinedIcon,
    },
  ];

  const manageCards = [
    {
      id: 'manage-workshops',
      title: 'Manage Workshops',
      description: 'Review and approve professor workshop requests',
      Icon: SchoolOutlinedIcon,
    },
    {
      id: 'archived-events',
      title: 'Archived Events',
      description: 'Browse historical data and past activations',
      Icon: ArchiveOutlinedIcon,
    },
  ];

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMessage({ type: '', text: '' });
  };

  const currentMenu = menuItems.find((item) => item.id === activeTab) || menuItems[0];

  const renderCardGrid = (cards) => (
    <Grid container spacing={2}>
      {cards.map((card) => (
        <Grid item xs={12} md={6} key={card.id}>
          <Card
            variant="outlined"
            onClick={() => handleTabChange(card.id)}
            sx={{
              cursor: 'pointer',
              height: '100%',
              transition: 'all 0.2s ease',
              borderRadius: 3,
              borderColor: 'rgba(92,106,196,0.2)',
              '&:hover': {
                borderColor: 'primary.main',
                transform: 'translateY(-4px)',
              },
            }}
          >
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="center">
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: 3,
                    background: card.accent || 'rgba(92,106,196,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: card.accent ? '#fff' : 'primary.main',
                  }}
                >
                  <card.Icon />
                </Box>
                <Box>
                  <Typography variant="h6">{card.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {card.description}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
            <CardActions sx={{ px: 3, pb: 3 }}>
              <Button onClick={() => handleTabChange(card.id)}>Open</Button>
            </CardActions>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Stack spacing={4}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Quick launch
              </Typography>
              {renderCardGrid(quickLaunchCards)}
            </Box>
            <Box>
              <Typography variant="h6" gutterBottom>
                Create events
              </Typography>
              {renderCardGrid(createEventCards)}
            </Box>
            <Box>
              <Typography variant="h6" gutterBottom>
                Manage & review
              </Typography>
              {renderCardGrid(manageCards)}
            </Box>
          </Stack>
        );
      case 'create-bazaar':
        return <CreateBazaarForm onSuccess={(msg) => showMessage('success', msg)} />;
      case 'create-trip':
        return <CreateTripForm onSuccess={(msg) => showMessage('success', msg)} />;
      case 'create-conference':
        return (
          <CreateConferenceForm
            onSuccess={(msg) => showMessage('success', msg)}
            onError={(msg) => showMessage('error', msg)}
          />
        );
      case 'create-gym-session':
        return <CreateGymSessionForm onSuccess={(msg) => showMessage('success', msg)} />;
      case 'view-gym-sessions':
        return <GymSessionManagement />;
      case 'manage-workshops':
        return <WorkshopManagement onMessage={showMessage} />;
      case 'view-events':
        return <ViewEvents />;
      case 'event-management':
        return <EventManagement />;
      case 'reports':
        return <EventReports />;
      case 'vendor-polls':
        return <VendorPollManagement />;
      case 'loyalty-partners':
        return <LoyaltyPartners user={user} />;
      case 'vendor-management':
        return <VendorApplicationManagement />;
      case 'booth-management':
        return <BoothApplicationManagement />;
      case 'archived-events':
        return <ArchivedEvents />;
      default:
        return null;
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100%',
        borderRadius: 3,
        overflow: 'hidden',
        border: '1px solid rgba(92,106,196,0.2)',
        boxShadow: '0 20px 60px rgba(20,29,68,0.08)',
      }}
    >
      <Box
        component="aside"
        sx={{
          width: sidebarOpen ? 280 : 88,
          transition: 'width 0.25s ease',
          borderRight: '1px solid rgba(92,106,196,0.15)',
          bgcolor: 'background.paper',
          py: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <IconButton
          onClick={() => setSidebarOpen((prev) => !prev)}
          sx={{
            alignSelf: sidebarOpen ? 'flex-end' : 'center',
            mb: 1,
          }}
        >
          {sidebarOpen ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </IconButton>

        <Stack
          spacing={1}
          alignItems={sidebarOpen ? 'flex-start' : 'center'}
          sx={{ px: sidebarOpen ? 3 : 1.5 }}
        >
          <Avatar
            sx={{
              width: 56,
              height: 56,
              bgcolor: 'primary.light',
              color: 'primary.contrastText',
              fontWeight: 600,
              fontSize: 24,
            }}
          >
            {user.username?.charAt(0).toUpperCase() || 'E'}
          </Avatar>
          {sidebarOpen && (
            <Box>
              <Typography variant="subtitle1">{user.username}</Typography>
              <Chip
                label="Events Office"
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mt: 0.5 }}
              />
            </Box>
          )}
        </Stack>

        <Divider sx={{ borderColor: 'rgba(92,106,196,0.2)' }} />

        <List sx={{ flexGrow: 1 }}>
          {menuItems.map((item) => (
            <ListItemButton
              key={item.id}
              selected={activeTab === item.id}
              onClick={() => handleTabChange(item.id)}
              sx={{
                borderRadius: sidebarOpen ? 2 : 3,
                mx: sidebarOpen ? 2 : 1,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'rgba(92,106,196,0.08)',
                  color: 'primary.main',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: sidebarOpen ? 32 : 'auto', color: 'inherit' }}>
                <item.Icon fontSize="small" />
              </ListItemIcon>
              {sidebarOpen && <ListItemText primary={item.label} />}
            </ListItemButton>
          ))}
        </List>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 3, md: 4 } }}>
        <Stack spacing={3}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="h4">{currentMenu.label}</Typography>
              <Typography variant="body2" color="text.secondary">
                {currentMenu.description}
              </Typography>
            </Box>
            <Stack direction="row" spacing={2} alignItems="center">
              <Notifications />
            </Stack>
          </Stack>

          {message.text && (
            <Alert severity={message.type === 'error' ? 'error' : 'success'}>{message.text}</Alert>
          )}

          {renderContent()}
        </Stack>
      </Box>
    </Box>
  );
};

export default EventsDashboard;
