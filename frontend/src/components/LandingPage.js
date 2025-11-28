import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Stack,
  alpha,
  useTheme,
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import SchoolIcon from '@mui/icons-material/School';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import GroupsIcon from '@mui/icons-material/Groups';
import SecurityIcon from '@mui/icons-material/Security';

const LandingPage = ({ isLoggedIn, userType }) => {
  const navigate = useNavigate();
  const theme = useTheme();

  const features = [
    {
      icon: <EventIcon sx={{ fontSize: 40 }} />,
      title: 'Discover Events',
      description: 'Browse bazaars, trips, workshops, and conferences happening on campus',
      color: '#6366f1',
    },
    {
      icon: <SchoolIcon sx={{ fontSize: 40 }} />,
      title: 'Academic Programs',
      description: 'Register for workshops, gym sessions, and educational activities',
      color: '#8b5cf6',
    },
    {
      icon: <StorefrontIcon sx={{ fontSize: 40 }} />,
      title: 'Vendor Services',
      description: 'Connect with vendors and explore exclusive loyalty partner offers',
      color: '#3b82f6',
    },
    {
      icon: <AdminPanelSettingsIcon sx={{ fontSize: 40 }} />,
      title: 'Seamless Management',
      description: 'Organize, track, and manage all campus activities in one place',
      color: '#10b981',
    },
  ];

  const benefits = [
    { icon: <CheckCircleIcon />, text: 'Easy event registration' },
    { icon: <TrendingUpIcon />, text: 'Real-time notifications' },
    { icon: <GroupsIcon />, text: 'Campus community' },
    { icon: <SecurityIcon />, text: 'Secure platform' },
  ];

  const handleGetStarted = () => {
    if (isLoggedIn) {
      if (userType === 'Admin') navigate('/admin');
      else if (userType === 'EventsOffice') navigate('/events');
      else if (userType === 'Professor') navigate('/workshops');
      else if (userType === 'Vendor') navigate('/vendor');
      else navigate('/dashboard');
    } else {
      navigate('/signup');
    }
  };

  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          position: 'relative',
          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          color: 'white',
          py: { xs: 10, md: 14 },
          overflow: 'hidden',
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={7}>
              <Stack spacing={4}>
                <Typography
                  variant="h1"
                  sx={{
                    fontWeight: 800,
                    fontSize: { xs: '2.5rem', sm: '3.5rem', md: '4rem' },
                    lineHeight: 1.1,
                  }}
                >
                  Welcome to Planit
                </Typography>
                <Typography
                  variant="h5"
                  sx={{
                    fontSize: { xs: '1.1rem', md: '1.3rem' },
                    fontWeight: 400,
                    opacity: 0.95,
                    maxWidth: 600,
                    lineHeight: 1.6,
                  }}
                >
                  Your all-in-one platform for campus events, activities, and community engagement.
                  Discover, register, and manage everything in one place.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleGetStarted}
                    sx={{
                      bgcolor: 'white',
                      color: '#6366f1',
                      px: 4,
                      py: 1.5,
                      fontSize: '1.05rem',
                      fontWeight: 600,
                      boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                      '&:hover': {
                        bgcolor: '#f9fafb',
                        boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
                      },
                    }}
                  >
                    {isLoggedIn ? 'Go to Dashboard' : 'Get Started Free'}
                  </Button>
                  {!isLoggedIn && (
                    <Button
                      variant="outlined"
                      size="large"
                      onClick={() => navigate('/login')}
                      sx={{
                        borderColor: 'white',
                        color: 'white',
                        px: 4,
                        py: 1.5,
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        borderWidth: 2,
                        '&:hover': {
                          borderColor: 'white',
                          borderWidth: 2,
                          bgcolor: 'rgba(255,255,255,0.1)',
                        },
                      }}
                    >
                      Sign In
                    </Button>
                  )}
                </Stack>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Benefits Bar */}
      <Box
        sx={{
          bgcolor: 'white',
          py: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={3}>
            {benefits.map((benefit, index) => (
              <Grid item xs={6} sm={3} key={index}>
                <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center">
                  <Box sx={{ color: 'primary.main', display: 'flex' }}>{benefit.icon}</Box>
                  <Typography variant="body2" fontWeight={600} color="text.primary">
                    {benefit.text}
                  </Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 10 }}>
        <Box textAlign="center" mb={7}>
          <Typography
            variant="h2"
            gutterBottom
            sx={{
              fontWeight: 700,
              fontSize: { xs: '2rem', md: '2.5rem' },
              color: 'text.primary',
              mb: 2,
            }}
          >
            Everything You Need
          </Typography>
          <Typography variant="h6" color="text.secondary" maxWidth={600} mx="auto">
            Powerful features to help you discover, manage, and participate in campus life
          </Typography>
        </Box>
        <Grid container spacing={3}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: `0 12px 24px ${alpha(feature.color, 0.15)}`,
                    borderColor: alpha(feature.color, 0.3),
                  },
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 64,
                      height: 64,
                      borderRadius: '12px',
                      background: alpha(feature.color, 0.1),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 20px',
                      color: feature.color,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 1.5 }}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Stats Section */}
      <Box
        sx={{
          bgcolor: '#f9fafb',
          py: 8,
          borderTop: '1px solid',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} textAlign="center">
            <Grid item xs={12} md={4}>
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 700,
                  color: 'primary.main',
                  mb: 1,
                }}
              >
                500+
              </Typography>
              <Typography variant="h6" color="text.secondary" fontWeight={600}>
                Active Events
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 700,
                  color: 'primary.main',
                  mb: 1,
                }}
              >
                10K+
              </Typography>
              <Typography variant="h6" color="text.secondary" fontWeight={600}>
                Community Members
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography
                variant="h2"
                sx={{
                  fontWeight: 700,
                  color: 'primary.main',
                  mb: 1,
                }}
              >
                50+
              </Typography>
              <Typography variant="h6" color="text.secondary" fontWeight={600}>
                Vendor Partners
              </Typography>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      {!isLoggedIn && (
        <Box
          sx={{
            py: 10,
            textAlign: 'center',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            color: 'white',
          }}
        >
          <Container maxWidth="md">
            <Typography
              variant="h3"
              gutterBottom
              sx={{
                fontWeight: 700,
                fontSize: { xs: '2rem', md: '2.5rem' },
                mb: 2,
              }}
            >
              Ready to Get Started?
            </Typography>
            <Typography variant="h6" sx={{ mb: 4, opacity: 0.95, fontWeight: 400 }}>
              Join thousands of students, staff, and vendors on Planit today
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/signup')}
              sx={{
                bgcolor: 'white',
                color: '#6366f1',
                px: 5,
                py: 1.5,
                fontSize: '1.05rem',
                fontWeight: 600,
                boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                '&:hover': {
                  bgcolor: '#f9fafb',
                  boxShadow: '0 6px 20px rgba(0,0,0,0.2)',
                },
              }}
            >
              Create Your Free Account
            </Button>
          </Container>
        </Box>
      )}
    </Box>
  );
};

export default LandingPage;
