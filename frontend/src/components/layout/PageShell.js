import React from 'react';
import { Container, Box, Paper, Typography } from '@mui/material';

const PageShell = ({ 
  children, 
  title, 
  subtitle, 
  maxWidth = 'lg', 
  disableCard = false 
}) => {
  return (
    <Container maxWidth={maxWidth} sx={{ py: 4 }}>
      {title && (
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body1" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
      )}
      {disableCard ? (
        children
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: 3,
            border: '1px solid rgba(92,106,196,0.2)',
          }}
        >
          {children}
        </Paper>
      )}
    </Container>
  );
};

export default PageShell;
