import React, { useEffect, useState } from 'react';
import { Box, Stack, Tabs, Tab, Typography, Alert, Paper } from '@mui/material';
import { authAPI, eventAPI, moderationAPI, ratingCommentAPI } from '../services/api';
import UserDashboard from './UserDashboard';
import GymCalendar from './GymCalendar';
import VendorApplicationManagement from './VendorApplicationManagement';
import BoothApplicationManagement from './BoothApplicationManagement';
import EventReports from './EventReports';
import Notifications from './Notifications';
import LoyaltyPartners from './LoyaltyPartners';
import './AdminPage.css';

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('user-dashboard');
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [createUserForm, setCreateUserForm] = useState({
    username: '',
    email: '',
    password: '',
    userType: 'Admin'
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [allComments, setAllComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Helper function to get display name based on user type
  const getDisplayName = (user) => {
    if (user.userType === 'Vendor') {
      return user.companyName;
    } else if (user.userType === 'Admin' || user.userType === 'EventsOffice') {
      return user.username;
    } else {
      // GUC users (Student, Staff, TA, Professor, Pending)
      return user.fullName || `${user.firstName} ${user.lastName}`;
    }
  };

  // Load user data and all users on component mount
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please login to access admin panel');
        return;
      }
      const response = await authAPI.getAllUsers(token);
      setUsers(response.data.users);
      setError('');
    } catch (err) {
      setError('Failed to load users. Please check your authentication.');
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Admin actions
  const handleApproveUser = async (userId, userType) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await authAPI.approveUser(userId, userType, token);
      await loadUsers(); // Reload users
      setSelectedUser(null);
    } catch (err) {
      setError('Failed to approve user');
      console.error('Error approving user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectUser = async (userId) => {
    if (!window.confirm('Are you sure you want to reject this user? This action cannot be undone.')) {
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await authAPI.rejectUser(userId, token);
      await loadUsers(); // Reload users
      setSelectedUser(null);
    } catch (err) {
      setError('Failed to reject user');
      console.error('Error rejecting user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await authAPI.deleteUser(userId, token);
      await loadUsers(); // Reload users
    } catch (err) {
      setError('Failed to delete user');
      console.error('Error deleting user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlockUser = async (userId) => {
    const reason = prompt('Please enter a reason for blocking this user:');
    if (!reason) {
      return; // User cancelled
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await moderationAPI.blockUser(userId, reason, token);
      await loadUsers(); // Reload users
      alert('User blocked successfully');
    } catch (err) {
      setError('Failed to block user');
      console.error('Error blocking user:', err);
      alert('Failed to block user: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblockUser = async (userId) => {
    if (!window.confirm('Are you sure you want to unblock this user?')) {
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await moderationAPI.unblockUser(userId, token);
      await loadUsers(); // Reload users
      alert('User unblocked successfully');
    } catch (err) {
      setError('Failed to unblock user');
      console.error('Error unblocking user:', err);
      alert('Failed to unblock user: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await authAPI.createAdminUser(createUserForm, token);
      setShowCreateUserModal(false);
      setCreateUserForm({
        username: '',
        email: '',
        password: '',
        userType: 'Admin'
      });
      await loadUsers(); // Reload users
    } catch (err) {
      setError('Failed to create user');
      console.error('Error creating user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  // Load all comments from all events
  const loadAllComments = async () => {
    try {
      setCommentsLoading(true);
      const token = localStorage.getItem('token');
      
      // Fetch all events with comments
      const response = await eventAPI.getAllEvents(token);
      const { bazaars, trips, workshops, conferences } = response.data;
      
      // Collect all comments from all event types
      const comments = [];
      
      bazaars?.forEach(event => {
        event.comments?.filter(c => !c.isDeleted).forEach(comment => {
          comments.push({
            ...comment,
            eventType: 'Bazaar',
            eventName: event.name,
            eventId: event._id
          });
        });
      });
      
      trips?.forEach(event => {
        event.comments?.filter(c => !c.isDeleted).forEach(comment => {
          comments.push({
            ...comment,
            eventType: 'Trip',
            eventName: event.name,
            eventId: event._id
          });
        });
      });
      
      workshops?.forEach(event => {
        event.comments?.filter(c => !c.isDeleted).forEach(comment => {
          comments.push({
            ...comment,
            eventType: 'Workshop',
            eventName: event.name,
            eventId: event._id
          });
        });
      });
      
      conferences?.forEach(event => {
        event.comments?.filter(c => !c.isDeleted).forEach(comment => {
          comments.push({
            ...comment,
            eventType: 'Conference',
            eventName: event.name,
            eventId: event._id
          });
        });
      });
      
      // Sort by most recent first
      comments.sort((a, b) => new Date(b.commentedAt) - new Date(a.commentedAt));
      
      setAllComments(comments);
    } catch (err) {
      console.error('Error loading comments:', err);
      setError('Failed to load comments');
    } finally {
      setCommentsLoading(false);
    }
  };

  // Delete a comment
  const handleDeleteComment = async (eventType, eventId, commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment? This action cannot be undone.')) {
      return;
    }
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await ratingCommentAPI.deleteComment(eventType.toLowerCase(), eventId, commentId, token);
      await loadAllComments(); // Reload comments
      alert('Comment deleted successfully');
    } catch (err) {
      console.error('Error deleting comment:', err);
      alert('Failed to delete comment: ' + (err.message || 'Unknown error'));
    } finally {
      setActionLoading(false);
    }
  };

  // Filter and sort users
  const filteredAndSortedUsers = users
    .filter(user => {
      const matchesSearch = 
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.firstName && user.firstName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.lastName && user.lastName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.companyName && user.companyName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.gucId && user.gucId.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesFilter = filterType === 'all' || user.userType === filterType;
      
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'name':
          const nameA = getDisplayName(a);
          const nameB = getDisplayName(b);
          return nameA.localeCompare(nameB);
        case 'type':
          return a.userType.localeCompare(b.userType);
        default:
          return 0;
      }
    });

  const getUserTypeColor = (userType) => {
    const colors = {
      'Student': '#3498db',
      'Staff': '#2ecc71',
      'TeacherAssistant': '#f39c12',
      'Professor': '#9b59b6',
      'Vendor': '#e74c3c',
      'Admin': '#34495e',
      'EventsOffice': '#1abc9c'
    };
    return colors[userType] || '#95a5a6';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const tabs = [
    { value: 'user-dashboard', label: 'User Dashboard' },
    { value: 'gym-calendar', label: 'Gym Calendar' },
    { value: 'loyalty-partners', label: 'Loyalty Partners' },
    { value: 'admin-panel', label: 'Admin Panel' },
    { value: 'vendor-management', label: 'Vendor Applications' },
    { value: 'booth-management', label: 'Booth Applications' },
    { value: 'comments-moderation', label: 'Comments Moderation' },
    { value: 'reports', label: 'Event Reports' },
  ];

  const handleTabChange = (_, value) => {
    setActiveTab(value);
    if (value === 'comments-moderation') {
      loadAllComments();
    }
  };

  if (loading) {
    return (
      <Box className="admin-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </Box>
    );
  }

  return (
    <Box className="admin-container">
      <Stack
        className="admin-header"
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
      >
        <Box>
          <Typography variant="h4">Admin Dashboard</Typography>
          <Typography color="text.secondary">
            Welcome, {user?.firstName || user?.companyName || user?.username}! Access user features and admin controls
          </Typography>
        </Box>
        <div className="header-actions">
          <Notifications />
        </div>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: '1px solid rgba(92,106,196,0.2)',
          mb: 3,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2 }}
        >
          {tabs.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
      </Paper>

      {/* Tab Content */}
      <div className="admin-content">
        {activeTab === 'user-dashboard' && user && (
          <UserDashboard user={user} />
        )}
        
        {activeTab === 'gym-calendar' && (
          <GymCalendar />
        )}

        {activeTab === 'loyalty-partners' && (
          <LoyaltyPartners user={user} />
        )}

        {activeTab === 'vendor-management' && (
          <VendorApplicationManagement />
        )}

        {activeTab === 'booth-management' && (
          <BoothApplicationManagement />
        )}

        {activeTab === 'reports' && (
          <EventReports />
        )}

        {activeTab === 'comments-moderation' && (
          <div className="comments-moderation-content">
            <div className="comments-moderation-header">
              <h2>Comments Moderation</h2>
              <p>Review and manage all comments across all events</p>
              <button onClick={loadAllComments} className="refresh-btn" disabled={commentsLoading}>
                {commentsLoading ? 'Loading...' : 'Refresh Comments'}
              </button>
            </div>

            {commentsLoading ? (
              <div className="loading">Loading comments...</div>
            ) : allComments.length === 0 ? (
              <div className="no-comments">
                <p>No comments found across all events.</p>
              </div>
            ) : (
              <div className="comments-list">
                <p className="comments-count">Total Comments: {allComments.length}</p>
                {allComments.map((comment) => (
                  <div key={`${comment.eventId}-${comment._id}`} className="comment-card">
                    <div className="comment-header">
                      <div className="comment-meta">
                        <span className="event-type-badge" style={{
                          backgroundColor: 
                            comment.eventType === 'Workshop' ? '#9b59b6' :
                            comment.eventType === 'Trip' ? '#3498db' :
                            comment.eventType === 'Conference' ? '#e74c3c' :
                            '#f39c12'
                        }}>
                          {comment.eventType}
                        </span>
                        <span className="event-name">{comment.eventName}</span>
                      </div>
                      <button 
                        className="delete-comment-btn"
                        onClick={() => handleDeleteComment(comment.eventType, comment.eventId, comment._id)}
                        disabled={actionLoading}
                        title="Delete this comment"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                    <div className="comment-body">
                      <div className="comment-author-info">
                        <strong>
                          {comment.user?.firstName && comment.user?.lastName
                            ? `${comment.user.firstName} ${comment.user.lastName}`
                            : comment.user?.username || 'Anonymous'}
                        </strong>
                        <span className="comment-date">
                          {formatDate(comment.commentedAt)}
                        </span>
                      </div>
                      <p className="comment-text">{comment.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'admin-panel' && (
          <div className="admin-panel-content">
            <div className="admin-panel-header">
              <h2>User Management</h2>
              <p>Manage all registered users in the system</p>
            </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={loadUsers} className="retry-btn">Retry</button>
        </div>
      )}

      <div className="admin-controls">
        <div className="search-section">
          <input
            type="text"
            placeholder="Search users by name, username, email, GUC ID, or company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-section">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="filter-select"
          >
            <option value="all">All User Types</option>
            <option value="Pending">Pending Approval</option>
            <option value="Student">Students</option>
            <option value="Staff">Staff</option>
            <option value="TeacherAssistant">Teaching Assistants</option>
            <option value="Professor">Professors</option>
            <option value="Vendor">Vendors</option>
            <option value="Admin">Admins</option>
            <option value="EventsOffice">Events Office</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name A-Z</option>
            <option value="type">User Type</option>
          </select>
        </div>
      </div>

      <div className="stats-section">
        <div className="stat-card">
          <h3>Total Users</h3>
          <p>{users.length}</p>
        </div>
        <div className="stat-card">
          <h3>GUC Users</h3>
          <p>{users.filter(u => u.userType !== 'Vendor').length}</p>
        </div>
        <div className="stat-card">
          <h3>Vendors</h3>
          <p>{users.filter(u => u.userType === 'Vendor').length}</p>
        </div>
        <div className="stat-card">
          <h3>Active Users</h3>
          <p>{users.filter(u => u.isActive).length}</p>
        </div>
      </div>

      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>User Type</th>
              <th>Name/Company</th>
              <th>Email</th>
              <th>GUC ID</th>
              <th>Status</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="no-data">
                  {searchTerm || filterType !== 'all' 
                    ? 'No users found matching your criteria' 
                    : 'No users found'
                  }
                </td>
              </tr>
            ) : (
              filteredAndSortedUsers.map(user => (
                <tr key={user._id} className="user-row" onClick={() => setSelectedUser(user)}>
                  <td>
                    <span 
                      className="user-type-badge"
                      style={{ backgroundColor: getUserTypeColor(user.userType) }}
                    >
                      {user.userType}
                    </span>
                  </td>
                  <td>
                    <div className="user-name">
                      <strong>{getDisplayName(user)}</strong>
                    </div>
                  </td>
                  <td>
                    <span className="user-email">{user.email}</span>
                  </td>
                  <td>
                    {user.gucId ? (
                      <span className="guc-id">{user.gucId}</span>
                    ) : (
                      <span className="no-guc-id">-</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {user.isVerified && (
                      <span className="verified-badge">Verified</span>
                    )}
                    {user.isBlocked && (
                      <span className="blocked-badge">Blocked</span>
                    )}
                  </td>
                  <td>
                    <span className="join-date">{formatDate(user.createdAt)}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Admin Controls */}
      <div className="admin-controls-section">
        <button 
          onClick={() => setShowCreateUserModal(true)}
          className="create-user-btn"
        >
          Create Admin/Events Office User
        </button>
      </div>

      {/* User Action Modal */}
      {selectedUser && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Manage User: {selectedUser.fullName || selectedUser.companyName}</h3>
            <div className="user-details">
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Type:</strong> {selectedUser.userType}</p>
              <p><strong>Status:</strong> 
                {selectedUser.isActive ? ' Active' : ' Inactive'} | 
                {selectedUser.isApprovedByAdmin ? ' Approved' : ' Pending'} | 
                {selectedUser.isVerified ? ' Verified' : ' Unverified'}
                {selectedUser.isBlocked && <span style={{ color: 'red', fontWeight: 'bold' }}> | BLOCKED</span>}
              </p>
              {selectedUser.isBlocked && selectedUser.blockReason && (
                <p><strong>Block Reason:</strong> {selectedUser.blockReason}</p>
              )}
            </div>
            
            {!selectedUser.isApprovedByAdmin && (
              <div className="approval-section">
                <h4>Approve User</h4>
                <select 
                  onChange={(e) => {
                    if (e.target.value) {
                      handleApproveUser(selectedUser._id, e.target.value);
                    }
                  }}
                  disabled={actionLoading}
                  className="user-type-select"
                >
                  <option value="">Select Role</option>
                  <option value="Student">Student</option>
                  <option value="Staff">Staff</option>
                  <option value="TeacherAssistant">Teaching Assistant</option>
                  <option value="Professor">Professor</option>
                </select>
              </div>
            )}
            
            <div className="modal-actions">
              {!selectedUser.isApprovedByAdmin && (
                <button 
                  onClick={() => handleRejectUser(selectedUser._id)}
                  className="action-btn reject"
                  disabled={actionLoading}
                >
                  Reject User
                </button>
              )}
              
              {/* Block/Unblock Buttons */}
              {selectedUser.userType !== 'Admin' && (
                selectedUser.isBlocked ? (
                  <button 
                    onClick={() => handleUnblockUser(selectedUser._id)}
                    className="action-btn unblock"
                    disabled={actionLoading}
                  >
                    Unblock User
                  </button>
                ) : (
                  <button 
                    onClick={() => handleBlockUser(selectedUser._id)}
                    className="action-btn block"
                    disabled={actionLoading}
                  >
                    Block User
                  </button>
                )
              )}
              
              <button 
                onClick={() => handleDeleteUser(selectedUser._id)}
                className="action-btn delete"
                disabled={actionLoading}
              >
                Delete User
              </button>
              <button 
                onClick={() => setSelectedUser(null)}
                className="action-btn cancel"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Create Admin/Events Office User</h3>
            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={createUserForm.username}
                  onChange={(e) => setCreateUserForm({...createUserForm, username: e.target.value})}
                  placeholder="Choose a unique username"
                  required
                />
              </div>
              
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={createUserForm.email}
                  onChange={(e) => setCreateUserForm({...createUserForm, email: e.target.value})}
                  placeholder="user@example.com"
                  required
                />
              </div>
              
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={createUserForm.password}
                  onChange={(e) => setCreateUserForm({...createUserForm, password: e.target.value})}
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>
              
              
              <div className="form-group">
                <label>User Type</label>
                <select
                  value={createUserForm.userType}
                  onChange={(e) => setCreateUserForm({...createUserForm, userType: e.target.value})}
                  required
                >
                  <option value="Admin">Admin</option>
                  <option value="EventsOffice">Events Office</option>
                </select>
              </div>
              
              <div className="modal-actions">
                <button 
                  type="submit"
                  className="action-btn primary"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Creating...' : 'Create User'}
                </button>
                <button 
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="action-btn cancel"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
          </div>
        )}
      </div>
    </Box>
  );
};

export default AdminPage;
