import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';

const PaymentCancel = () => {
  const navigate = useNavigate();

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
          <ReportProblemOutlinedIcon color="warning" sx={{ fontSize: 64 }} />
          <Stack spacing={1}>
            <Typography variant="h5">Payment Cancelled</Typography>
            <Typography color="text.secondary">
              You have cancelled the payment process. No charges were made to your account.
            </Typography>
          </Stack>
          <Button variant="contained" onClick={() => navigate('/dashboard')} sx={{ width: '100%' }}>
            Back to Dashboard
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};

export default PaymentCancel;


