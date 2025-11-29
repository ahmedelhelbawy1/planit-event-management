import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import HowToVoteIcon from '@mui/icons-material/HowToVote';
import RedeemIcon from '@mui/icons-material/Redeem';
import PeopleAltIcon from '@mui/icons-material/PeopleAlt';
import { eventAPI } from '../services/api';
import CreateWorkshopForm from './CreateWorkshopForm';
import EditWorkshopModal from './EditWorkshopModal';
import Notifications from './Notifications';
import WorkshopParticipants from './WorkshopParticipants';
import LoyaltyPartners from './LoyaltyPartners';
import VendorPolls from './VendorPolls';

const tabs = [
  { value: 'my-workshops', label: 'My Workshops', icon: <EventAvailableIcon fontSize="small" /> },
  { value: 'create-workshop', label: 'Create Workshop', icon: <AddCircleOutlineIcon fontSize="small" /> },
  { value: 'vendor-polls', label: 'Vendor Polls', icon: <HowToVoteIcon fontSize="small" /> },
  { value: 'loyalty-partners', label: 'Loyalty Partners', icon: <RedeemIcon fontSize="small" /> },
];

const ProfessorDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('my-workshops');
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editingWorkshop, setEditingWorkshop] = useState(null);
  const [viewingParticipants, setViewingParticipants] = useState(null);

  useEffect(() => {
    loadWorkshops();
  }, []);

  const loadWorkshops = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await eventAPI.getWorkshops(token);
      setWorkshops(response.data.workshops || []);
      setError('');
    } catch (err) {
      setError('Failed to load workshops');
      console.error('Error loading workshops:', err);
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleWorkshopCreated = async () => {
    showMessage('success', 'Workshop created and submitted for review!');
    await loadWorkshops();
    setActiveTab('my-workshops');
  };

  const handleWorkshopUpdated = async () => {
    showMessage('success', 'Workshop updated successfully!');
    setEditingWorkshop(null);
    await loadWorkshops();
  };

  const handleDeleteWorkshop = async (workshopId, workshopName) => {
    if (!window.confirm(`Are you sure you want to delete "${workshopName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await eventAPI.deleteWorkshop(workshopId, token);
      showMessage('success', 'Workshop deleted successfully!');
      await loadWorkshops();
    } catch (error) {
      showMessage('error', error.message || 'Failed to delete workshop');
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { text: 'Pending Review', color: 'warning' },
      published: { text: 'Published', color: 'success' },
      rejected: { text: 'Rejected', color: 'error' },
      needs_edits: { text: 'Needs Edits', color: 'info' },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return <Chip label={config.text} color={config.color} variant="outlined" />;
  };

  const renderMyWorkshops = () => {
    if (loading) {
      return (
        <Stack alignItems="center" justifyContent="center" py={6}>
          <CircularProgress />
          <Typography mt={2}>Loading workshops...</Typography>
        </Stack>
      );
    }

    if (workshops.length === 0) {
      return (
        <Stack spacing={2} alignItems="center" py={6}>
          <PeopleAltIcon fontSize="large" color="primary" />
          <Typography variant="h6">No Workshops Yet</Typography>
          <Typography color="text.secondary" textAlign="center" maxWidth={420}>
            You haven’t created any workshops yet. Click “Create Workshop” to get started!
          </Typography>
          <Button
            variant="contained"
            onClick={() => setActiveTab('create-workshop')}
            startIcon={<AddCircleOutlineIcon />}
          >
            Create your first workshop
          </Button>
        </Stack>
      );
    }

    return (
      <Grid container spacing={3}>
        {workshops.map((workshop) => (
          <Grid item xs={12} key={workshop._id}>
            <Card
              variant="outlined"
              sx={{
                borderRadius: 3,
                borderColor: 'rgba(92,106,196,0.2)',
              }}
            >
              <CardContent>
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  justifyContent="space-between"
                  spacing={2}
                  alignItems={{ xs: 'flex-start', md: 'center' }}
                  mb={2}
                >
                  <Box>
                    <Typography variant="h6">{workshop.name}</Typography>
                    <Typography color="text.secondary" variant="body2">
                      {workshop.facultyResponsible}
                    </Typography>
                  </Box>
                  {getStatusBadge(workshop.status)}
                </Stack>

                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Location
                    </Typography>
                    <Typography variant="body1">{workshop.location}</Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Capacity
                    </Typography>
                    <Typography variant="body1">
                      {workshop.capacity} participants
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Starts
                    </Typography>
                    <Typography variant="body1">
                      {formatDateTime(workshop.startDateTime)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Ends
                    </Typography>
                    <Typography variant="body1">
                      {formatDateTime(workshop.endDateTime)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Budget
                    </Typography>
                    <Typography variant="body1">
                      {workshop.requiredBudget} EGP ({workshop.fundingSource})
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body2" color="text.secondary">
                      Registration deadline
                    </Typography>
                    <Typography variant="body1">
                      {formatDateTime(workshop.registrationDeadline)}
                    </Typography>
                  </Grid>
                </Grid>

                {workshop.eventsOfficeFeedback && (
                  <Box mt={2}>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Events Office Feedback
                    </Typography>
                    <Typography variant="body1">{workshop.eventsOfficeFeedback}</Typography>
                  </Box>
                )}

                {workshop.reviewedBy && (
                  <Typography mt={2} variant="body2" color="text.secondary">
                    Reviewed by {workshop.reviewedBy.username} on {formatDateTime(workshop.reviewedAt)}
                  </Typography>
                )}
              </CardContent>
              <CardActions sx={{ px: 3, pb: 3, flexWrap: 'wrap', gap: 1 }}>
                {workshop.status === 'published' && (
                  <Button
                    variant="outlined"
                    startIcon={<PeopleAltIcon />}
                    onClick={() => setViewingParticipants(workshop)}
                  >
                    View participants
                  </Button>
                )}
                {(workshop.status === 'pending' ||
                  workshop.status === 'needs_edits' ||
                  workshop.status === 'rejected') && (
                  <>
                    {(workshop.status === 'pending' || workshop.status === 'needs_edits') && (
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={() => setEditingWorkshop(workshop)}
                      >
                        Edit workshop
                      </Button>
                    )}
                    <Button
                      variant="text"
                      color="error"
                      onClick={() => handleDeleteWorkshop(workshop._id, workshop.name)}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4">
            Welcome, Professor {user.lastName || user.username}!
          </Typography>
          <Typography color="text.secondary">
            Create and manage your workshops
          </Typography>
        </Box>
        <Notifications />
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {message.text && (
        <Alert
          severity={message.type === 'error' ? 'error' : 'success'}
          onClose={() => setMessage({ type: '', text: '' })}
          sx={{ mb: 3 }}
        >
          {message.text}
        </Alert>
      )}

      <Box
        sx={{
          border: '1px solid rgba(92,106,196,0.2)',
          borderRadius: 3,
          px: 2,
          mb: 3,
          bgcolor: 'background.paper',
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="scrollable"
          scrollButtons="auto"
        >
          {tabs.map((tab) => (
            <Tab
              key={tab.value}
              value={tab.value}
              iconPosition="start"
              icon={tab.icon}
              label={
                tab.value === 'my-workshops'
                  ? `${tab.label} (${workshops.length})`
                  : tab.label
              }
            />
          ))}
        </Tabs>
      </Box>

      <Box
        sx={{
          borderRadius: 3,
          border: '1px solid rgba(92,106,196,0.2)',
          bgcolor: 'background.paper',
          p: { xs: 2, md: 3 },
        }}
      >
        {activeTab === 'my-workshops' && renderMyWorkshops()}
        {activeTab === 'create-workshop' && <CreateWorkshopForm onSuccess={handleWorkshopCreated} />}
        {activeTab === 'vendor-polls' && <VendorPolls user={user} />}
        {activeTab === 'loyalty-partners' && <LoyaltyPartners user={user} />}
      </Box>

      {/* Edit Workshop Modal */}
      {editingWorkshop && (
        <EditWorkshopModal
          workshop={editingWorkshop}
          isOpen={!!editingWorkshop}
          onClose={() => setEditingWorkshop(null)}
          onSuccess={handleWorkshopUpdated}
        />
      )}

      {/* Workshop Participants Modal */}
      {viewingParticipants && (
        <WorkshopParticipants
          workshopId={viewingParticipants._id}
          workshopName={viewingParticipants.name}
          onClose={() => setViewingParticipants(null)}
        />
      )}
    </Box>
  );
};

export default ProfessorDashboard;

