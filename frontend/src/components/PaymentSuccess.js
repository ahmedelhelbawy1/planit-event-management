import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import { paymentAPI, vendorApplicationAPI } from '../services/api';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyPayment = async () => {
      const sessionId = searchParams.get('session_id');
      const paymentType = searchParams.get('type');

      if (!sessionId) {
        setStatus('error');
        setMessage('Invalid payment session');
        return;
      }

      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setStatus('error');
          setMessage('Please login to continue');
          return;
        }

        let response;
        if (paymentType === 'vendor_bazaar') {
          response = await vendorApplicationAPI.verifyBazaarPayment(sessionId, token);
        } else if (paymentType === 'vendor_booth') {
          response = await vendorApplicationAPI.verifyBoothPayment(sessionId, token);
        } else {
          response = await paymentAPI.verifyPayment(sessionId, token);
        }

        if (response.success) {
          setStatus('success');
          setMessage(response.message);
        } else {
          setStatus('error');
          setMessage(response.message || 'Payment verification failed');
        }
      } catch (error) {
        console.error('Payment verification error:', error);
        setStatus('error');
        setMessage(error.message || 'Failed to verify payment');
      }
    };

    verifyPayment();
  }, [searchParams]);

  const renderIcon = () => {
    switch (status) {
      case 'success':
        return <CheckCircleOutlineIcon color="success" sx={{ fontSize: 64 }} />;
      case 'error':
        return <ErrorOutlineIcon color="error" sx={{ fontSize: 64 }} />;
      default:
        return <HourglassTopIcon color="primary" sx={{ fontSize: 64 }} />;
    }
  };

  return (
    <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
      <Paper
        elevation={0}
        sx={{
          maxWidth: 520,
          width: '100%',
          p: { xs: 4, md: 5 },
          textAlign: 'center',
          borderRadius: 4,
          border: '1px solid rgba(92,106,196,0.2)',
        }}
      >
        <Stack spacing={3} alignItems="center">
          {renderIcon()}
          {status === 'verifying' && <CircularProgress color="primary" />}
          <Stack spacing={1}>
            <Typography variant="h5">
              {status === 'success' && 'Payment Successful'}
              {status === 'error' && 'Payment Failed'}
              {status === 'verifying' && 'Verifying Payment...'}
            </Typography>
            <Typography color="text.secondary">
              {status === 'verifying'
                ? 'Please wait while we confirm your payment.'
                : message}
            </Typography>
          </Stack>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ width: '100%' }}
          >
            {status === 'success' && (
              <>
                <Button
                  fullWidth
                  variant='contained'
                  onClick={() => navigate('/my-registrations')}
                >
                  View My Registrations
                </Button>
                <Button
                  fullWidth
                  variant='outlined'
                  onClick={() => navigate('/dashboard')}
                >
                  Back to Dashboard
                </Button>
              </>
            )}
            {status === 'error' && (
              <Button
                fullWidth
                variant='contained'
                color='error'
                onClick={() => navigate('/dashboard')}
              >
                Back to Dashboard
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
};

export default PaymentSuccess;

