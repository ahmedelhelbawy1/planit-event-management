import React, { useState, useEffect } from 'react';
import { authAPI, eventAPI } from '../services/api';
import UserDashboard from './UserDashboard';
import GymCalendar from './GymCalendar';
import VendorApplicationManagement from './VendorApplicationManagement';
import BoothApplicationManagement from './BoothApplicationManagement';
import './AdminPage.css';

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('user-dashboard');
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loyaltyPending, setLoyaltyPending] = useState([]);
  const [loyaltyPartners, setLoyaltyPartners] = useState([]);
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
    loadLoyalty();
  }, []);

  const loadLoyalty = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      // pending applications
      const respPending = await eventAPI.getLoyaltyApplications('pending', token);
      const pendingApps = respPending && respPending.data ? respPending.data.applications || [] : [];
      // approved partners
      const respPartners = await eventAPI.getLoyaltyPartners(token, 1, 100, true);
      const partners = respPartners && respPartners.data ? respPartners.data.partners || [] : [];
      setLoyaltyPending(pendingApps);
      setLoyaltyPartners(partners.filter(p => p.status === 'accepted'));
    } catch (err) {
      console.error('Failed to load loyalty applications', err);
    }
  };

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

  if (loading) {
    return (
      <div className="admin-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <p>Welcome, {user?.firstName || user?.companyName || user?.username}! Access user features and admin controls</p>
      </div>

      {/* Navigation Tabs */}
      <div className="admin-tabs">
        <button 
          className={`tab-button ${activeTab === 'user-dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('user-dashboard')}
        >
          User Dashboard
        </button>
        <button 
          className={`tab-button ${activeTab === 'gym-calendar' ? 'active' : ''}`}
          onClick={() => setActiveTab('gym-calendar')}
        >
          Gym Calendar
        </button>
        <button 
          className={`tab-button ${activeTab === 'admin-panel' ? 'active' : ''}`}
          onClick={() => setActiveTab('admin-panel')}
        >
          Admin Panel
        </button>
        <button
          className={`tab-button ${activeTab === 'vendor-management' ? 'active' : ''}`}
          onClick={() => setActiveTab('vendor-management')}
        >
          Vendor Applications
        </button>
        <button
          className={`tab-button ${activeTab === 'booth-management' ? 'active' : ''}`}
          onClick={() => setActiveTab('booth-management')}
        >
          Booth Applications
        </button>
        <button
          className={`tab-button ${activeTab === 'loyalty-management' ? 'active' : ''}`}
          onClick={() => setActiveTab('loyalty-management')}
        >
          Loyalty Applications
        </button>
      </div>

      {/* Tab Content */}
      <div className="admin-content">
        {activeTab === 'user-dashboard' && user && (
          <UserDashboard user={user} />
        )}
        
        {activeTab === 'gym-calendar' && (
          <GymCalendar />
        )}

        {activeTab === 'vendor-management' && (
          <VendorApplicationManagement />
        )}

        {activeTab === 'booth-management' && (
          <BoothApplicationManagement />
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
              </p>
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

        {activeTab === 'loyalty-management' && (
          <div className="loyalty-management">
            <h2>Loyalty Program — Applications</h2>
            <p>Review vendor applications for the loyalty program.</p>

            <div className="applications-section">
              <h3>Pending Applications</h3>
              {loyaltyPending.length === 0 ? (
                <div>No pending applications</div>
              ) : (
                loyaltyPending.map(a => (
                  <div key={a._id} className="application-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong>{a.vendorName}</strong>
                        <div>Discount: {a.discountRate}% — Promo: {a.promoCode || '—'}</div>
                        <div><small>{a.terms || ''}</small></div>
                      </div>
                      <div>
                        <button className="btn" onClick={async () => { if (!window.confirm('Accept this application?')) return; const token = localStorage.getItem('token'); await eventAPI.acceptLoyaltyApplication(a._id, token); await loadLoyalty(); }}>Accept</button>
                        <button className="btn danger" style={{ marginLeft: 8 }} onClick={async () => { const reason = prompt('Enter rejection reason (optional)'); const token = localStorage.getItem('token'); await eventAPI.rejectLoyaltyApplication(a._id, reason || '', token); await loadLoyalty(); }}>Reject</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              <h3>Approved Partners</h3>
              {loyaltyPartners.length === 0 ? (
                <div>No approved partners</div>
              ) : (
                <div className="partners-list">
                  <div className="table header">
                    <div className="cell">Vendor</div>
                    <div className="cell">Discount</div>
                    <div className="cell">Promo</div>
                    <div className="cell">Active</div>
                  </div>
                  {loyaltyPartners.map(p => (
                    <div className="table row" key={p._id}>
                      <div className="cell">{p.vendorName || '—'}</div>
                      <div className="cell">{p.discountRate}%</div>
                      <div className="cell">{p.promoCode || '—'}</div>
                      <div className="cell">{p.isActive ? 'Yes' : 'No'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
