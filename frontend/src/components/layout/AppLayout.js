import React, { useMemo } from 'react';
import { AppBar, Toolbar, Button, Stack, Box, Typography, Divider, Container, IconButton } from '@mui/material';
import { Link as RouterLink, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const AppLayout = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = useMemo(() => {
    if (!user) {
      return [
        { label: 'Sign Up', to: '/signup', variant: 'text' },
        { label: 'Login', to: '/login', variant: 'contained' },
      ];
    }

    const items = [];
    const { userType } = user;

    if (userType === 'Admin') {
      items.push({ label: 'Admin', to: '/admin' });
    }

    if (userType === 'EventsOffice') {
      items.push({ label: 'Events Office', to: '/events' });
    }

    if (userType === 'Professor') {
      items.push(
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'My Workshops', to: '/workshops' },
        { label: 'Registrations', to: '/my-registrations' }
      );
    }

    if (
      userType === 'Student' ||
      userType === 'Staff' ||
      userType === 'TeacherAssistant'
    ) {
      items.push(
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Registrations', to: '/my-registrations' }
      );
    }

    if (userType === 'Vendor') {
      items.push(
        { label: 'Vendor Hub', to: '/vendor' },
        { label: 'Platform Booth', to: '/platform-booth' }
      );
    }

    return items;
  }, [user]);

  // Determine if we should show the back button
  const shouldShowBackButton = useMemo(() => {
    const noBackButtonPaths = ['/', '/login', '/signup'];
    return !noBackButtonPaths.includes(location.pathname) && user;
  }, [location.pathname, user]);

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Toolbar sx={{ maxWidth: 1200, width: '100%', mx: 'auto', py: 1.5 }}>
          <Button
            component={RouterLink}
            to="/"
            variant="text"
            sx={{
              fontSize: 24,
              fontWeight: 700,
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              '&:hover': {
                backgroundColor: 'transparent',
              },
            }}
          >
            Planit
          </Button>

          <Box flexGrow={1} />

          <Stack direction="row" spacing={1.5} alignItems="center">
            {user && (
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, display: { xs: 'none', sm: 'block' } }}>
                Hi, {user.firstName || user.companyName || user.username}
              </Typography>
            )}

            {navItems.map((item) => (
              <Button
                key={item.label}
                component={NavLink}
                to={item.to}
                variant={item.variant || 'text'}
                sx={{
                  color: 'text.primary',
                  fontWeight: 600,
                  '&.active': {
                    color: 'primary.main',
                    bgcolor: 'rgba(99,102,241,0.08)',
                  },
                }}
              >
                {item.label}
              </Button>
            ))}

            {user && (
              <>
                <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                <Button variant="outlined" onClick={onLogout}>
                  Logout
                </Button>
              </>
            )}
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Back Button Bar */}
      {shouldShowBackButton && (
        <Box
          sx={{
            bgcolor: 'background.default',
            borderBottom: '1px solid',
            borderColor: 'divider',
            py: 1.5,
          }}
        >
          <Container maxWidth="xl">
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={handleBack}
              sx={{
                color: 'text.secondary',
                fontWeight: 600,
                '&:hover': {
                  color: 'primary.main',
                  bgcolor: 'rgba(99,102,241,0.08)',
                },
              }}
            >
              Back
            </Button>
          </Container>
        </Box>
      )}

      <Box
        component="main"
        sx={{
          minHeight: 'calc(100vh - 72px)',
          bgcolor: 'background.default',
        }}
      >
        <Outlet />
      </Box>
    </>
  );
};

export default AppLayout;
