import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import HowToRegIcon from '@mui/icons-material/HowToReg';

const initialFormState = {
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  firstName: '',
  lastName: '',
  gucId: '',
  companyName: '',
};

const SignupForm = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('guc');
  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleTabChange = (_, value) => {
    setActiveTab(value);
    setFormData(initialFormState);
    setErrors({});
    setMessage({ type: '', text: '' });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters long';
    } else if (formData.username.length > 30) {
      newErrors.username = 'Username must not exceed 30 characters';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (activeTab === 'guc') {
      if (!formData.firstName) {
        newErrors.firstName = 'First name is required';
      } else if (formData.firstName.length < 2) {
        newErrors.firstName = 'First name must be at least 2 characters long';
      }

      if (!formData.lastName) {
        newErrors.lastName = 'Last name is required';
      } else if (formData.lastName.length < 2) {
        newErrors.lastName = 'Last name must be at least 2 characters long';
      }

      if (!formData.gucId) {
        newErrors.gucId = 'GUC ID is required';
      } else if (formData.gucId.length < 3) {
        newErrors.gucId = 'GUC ID must be at least 3 characters long';
      }
    }

    if (activeTab === 'vendor') {
      if (!formData.companyName) {
        newErrors.companyName = 'Company name is required';
      } else if (formData.companyName.length < 2) {
        newErrors.companyName = 'Company name must be at least 2 characters long';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      let response;
      if (activeTab === 'guc') {
        response = await authAPI.signupGUCUser({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          gucId: formData.gucId,
        });
      } else {
        response = await authAPI.signupVendor({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          companyName: formData.companyName,
        });
      }

      setMessage({
        type: 'success',
        text: response.data.message,
      });
      setFormData(initialFormState);
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || 'Registration failed. Please try again.';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const renderTextField = (props) => (
    <TextField
      {...props}
      fullWidth
      value={formData[props.name]}
      onChange={handleInputChange}
      error={Boolean(errors[props.name])}
      helperText={errors[props.name]}
    />
  );

  return (
    <Container maxWidth="md" sx={{ py: 8 }}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 4, md: 5 },
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)',
        }}
      >
        <Stack spacing={4}>
          {/* Header */}
          <Box textAlign="center">
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 20px',
                boxShadow: '0 10px 25px rgba(99,102,241,0.3)',
              }}
            >
              <HowToRegIcon sx={{ fontSize: 36, color: 'white' }} />
            </Box>
            <Typography
              variant="h4"
              gutterBottom
              sx={{
                fontWeight: 700,
                color: 'text.primary',
              }}
            >
              Create Your Account
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Join the Planit community today
            </Typography>
          </Box>

          {/* Tabs */}
          <Box>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              centered
              sx={{
                '& .MuiTabs-indicator': {
                  height: 3,
                  borderRadius: '3px 3px 0 0',
                },
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontSize: '1rem',
                  fontWeight: 600,
                  minWidth: 150,
                  color: 'text.secondary',
                  '&.Mui-selected': {
                    color: 'primary.main',
                  },
                },
              }}
            >
              <Tab
                value="guc"
                label={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <BadgeOutlinedIcon fontSize="small" />
                    <span>GUC User</span>
                  </Stack>
                }
              />
              <Tab
                value="vendor"
                label={
                  <Stack direction="row" spacing={1} alignItems="center">
                    <BusinessOutlinedIcon fontSize="small" />
                    <span>Vendor</span>
                  </Stack>
                }
              />
            </Tabs>
          </Box>

          {/* Tab Description */}
          <Alert
            severity="info"
            sx={{
              borderRadius: 2,
              backgroundColor: '#eff6ff',
              color: '#1e40af',
              '& .MuiAlert-icon': {
                color: '#3b82f6',
              },
            }}
          >
            {activeTab === 'guc' ? (
              <>
                <strong>GUC Community Member</strong>
                <br />
                Register as a member of the GUC community. Administrators will review your profile and
                assign the appropriate role.
              </>
            ) : (
              <>
                <strong>Vendor Partner</strong>
                <br />
                Register as a vendor to offer services, reserve booths, and participate in campus events.
              </>
            )}
          </Alert>

          {/* Message Alert */}
          {message.text && (
            <Alert
              severity={message.type === 'error' ? 'error' : 'success'}
              sx={{ borderRadius: 2 }}
            >
              {message.text}
            </Alert>
          )}

          {/* Form */}
          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              {/* Username & Email */}
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  {renderTextField({
                    label: 'Username',
                    name: 'username',
                    placeholder: 'Choose a username',
                    required: true,
                    InputProps: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonOutlineIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                    },
                  })}
                </Grid>
                <Grid item xs={12} md={6}>
                  {renderTextField({
                    label: 'Email',
                    name: 'email',
                    type: 'email',
                    placeholder: 'you@example.com',
                    required: true,
                    InputProps: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <EmailOutlinedIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                    },
                  })}
                </Grid>
              </Grid>

              {/* Password Fields */}
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  {renderTextField({
                    label: 'Password',
                    name: 'password',
                    type: showPassword ? 'text' : 'password',
                    required: true,
                    InputProps: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                            size="small"
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  })}
                </Grid>
                <Grid item xs={12} md={6}>
                  {renderTextField({
                    label: 'Confirm Password',
                    name: 'confirmPassword',
                    type: showConfirmPassword ? 'text' : 'password',
                    required: true,
                    InputProps: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ color: 'text.secondary' }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            edge="end"
                            size="small"
                          >
                            {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  })}
                </Grid>
              </Grid>

              {/* GUC User Fields */}
              {activeTab === 'guc' && (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    {renderTextField({
                      label: 'First Name',
                      name: 'firstName',
                      required: true,
                    })}
                  </Grid>
                  <Grid item xs={12} md={6}>
                    {renderTextField({
                      label: 'Last Name',
                      name: 'lastName',
                      required: true,
                    })}
                  </Grid>
                  <Grid item xs={12}>
                    {renderTextField({
                      label: 'GUC ID',
                      name: 'gucId',
                      placeholder: 'e.g. 51-XXXXX',
                      required: true,
                      InputProps: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <BadgeOutlinedIcon sx={{ color: 'text.secondary' }} />
                          </InputAdornment>
                        ),
                      },
                    })}
                  </Grid>
                </Grid>
              )}

              {/* Vendor Fields */}
              {activeTab === 'vendor' && (
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    {renderTextField({
                      label: 'Company Name',
                      name: 'companyName',
                      placeholder: 'Your company name',
                      required: true,
                      InputProps: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <BusinessOutlinedIcon sx={{ color: 'text.secondary' }} />
                          </InputAdornment>
                        ),
                      },
                    })}
                  </Grid>
                </Grid>
              )}

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                fullWidth
                sx={{
                  py: 1.5,
                  fontSize: '1rem',
                  fontWeight: 600,
                  mt: 1,
                }}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </Button>
            </Stack>
          </Box>

          {/* Footer */}
          <Box textAlign="center">
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Button
                component={RouterLink}
                to="/login"
                variant="text"
                sx={{
                  fontWeight: 600,
                  p: 0,
                  minWidth: 'auto',
                  '&:hover': {
                    backgroundColor: 'transparent',
                    textDecoration: 'underline',
                  },
                }}
              >
                Sign in here
              </Button>
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
};

export default SignupForm;
