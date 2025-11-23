import React, { useState } from 'react';
import { eventAPI } from '../services/api';
import CreateBazaarForm from './CreateBazaarForm';
import CreateTripForm from './CreateTripForm';
import CreateConferenceForm from './CreateConferenceForm';
import CreateGymSessionForm from './CreateGymSessionForm';
import ViewEvents from './ViewEvents';
import WorkshopManagement from './WorkshopManagement';
import VendorApplicationManagement from './VendorApplicationManagement';
import BoothApplicationManagement from './BoothApplicationManagement';
import PartnersAdmin from './PartnersAdmin';
import AccessControl from './AccessControl';
import './EventsDashboard.css';

const EventsDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [message, setMessage] = useState({ type: '', text: '' });

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMessage({ type: '', text: '' });
  };

  return (
    <div className="events-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <h1>Welcome, {user.username}!</h1>
        <p>Events Office Dashboard - Manage your events and activities</p>
      </div>

      {/* Navigation Tabs */}
      <div className="dashboard-tabs">
        <div className="tab-row">
          <button 
            className={`tab-button ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleTabChange('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`tab-button ${activeTab === 'create-bazaar' ? 'active' : ''}`}
            onClick={() => handleTabChange('create-bazaar')}
          >
            Create Bazaar
          </button>
          <button 
            className={`tab-button ${activeTab === 'create-trip' ? 'active' : ''}`}
            onClick={() => handleTabChange('create-trip')}
          >
            Create Trip
          </button>
          <button 
            className={`tab-button ${activeTab === 'manage-workshops' ? 'active' : ''}`}
            onClick={() => handleTabChange('manage-workshops')}
          >
            Manage Workshops
          </button>
          <button 
            className={`tab-button ${activeTab === 'create-conference' ? 'active' : ''}`}
            onClick={() => handleTabChange('create-conference')}
          >
            Create Conference
          </button>
          <button 
            className={`tab-button ${activeTab === 'create-gym-session' ? 'active' : ''}`}
            onClick={() => handleTabChange('create-gym-session')}
          >
            Create Gym Session
          </button>
        </div>
        <div className="tab-row">
          <button 
            className={`tab-button ${activeTab === 'view-events' ? 'active' : ''}`}
            onClick={() => handleTabChange('view-events')}
          >
            View Events
          </button>
          <button 
            className={`tab-button ${activeTab === 'vendor-management' ? 'active' : ''}`}
            onClick={() => handleTabChange('vendor-management')}
          >
            Vendor Applications
          </button>
          <button 
            className={`tab-button ${activeTab === 'booth-management' ? 'active' : ''}`}
            onClick={() => handleTabChange('booth-management')}
          >
            Booth Applications
          </button>
          <button 
            className={`tab-button ${activeTab === 'guc-loyalty' ? 'active' : ''}`}
            onClick={() => handleTabChange('guc-loyalty')}
          >
            GUC Loyalty
          </button>
          <button 
            className={`tab-button ${activeTab === 'access-control' ? 'active' : ''}`}
            onClick={() => handleTabChange('access-control')}
          >
            Access Control
          </button>
        </div>
      </div>

      {/* Message Display */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Tab Content */}
      <div className="dashboard-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-overview">
            <h2>Dashboard Overview</h2>
            <div className="overview-cards">
              <div className="overview-card">
                <h3>Quick Actions</h3>
                <div className="quick-actions">
                  <button 
                    className="action-button primary"
                    onClick={() => setActiveTab('create-bazaar')}
                  >
                    Create New Bazaar
                  </button>
                  <button 
                    className="action-button secondary"
                    onClick={() => setActiveTab('create-trip')}
                  >
                    Create New Trip
                  </button>
                  <button 
                    className="action-button tertiary"
                    onClick={() => setActiveTab('manage-workshops')}
                  >
                    Manage Workshops
                  </button>
                  <button 
                    className="action-button quaternary"
                    onClick={() => setActiveTab('create-conference')}
                  >
                    Create New Conference
                  </button>
                  <button 
                    className="action-button quinary"
                    onClick={() => setActiveTab('create-gym-session')}
                  >
                    Create New Gym Session
                  </button>
                </div>
              </div>
              
              <div className="overview-card">
                <h3>Event Management</h3>
                <p>View and manage all your created events including bazaars, trips, workshops, conferences, and gym sessions.</p>
                <button 
                  className="action-button"
                  onClick={() => setActiveTab('view-events')}
                >
                  View All Events
                </button>
              </div>

              <div className="overview-card">
                <h3>Vendor Management</h3>
                <p>Review and manage vendor applications for bazaars.</p>
                <button 
                  className="action-button"
                  onClick={() => setActiveTab('vendor-management')}
                >
                  Manage Vendor Applications
                </button>
              </div>

              <div className="overview-card">
                <h3>Booth Management</h3>
                <p>Review and manage platform booth applications.</p>
                <button 
                  className="action-button"
                  onClick={() => setActiveTab('booth-management')}
                >
                  Manage Booth Applications
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'create-bazaar' && (
          <CreateBazaarForm onSuccess={(message) => showMessage('success', message)} />
        )}

        {activeTab === 'create-trip' && (
          <CreateTripForm onSuccess={(message) => showMessage('success', message)} />
        )}

        {activeTab === 'manage-workshops' && (
          <WorkshopManagement onMessage={showMessage} />
        )}

        {activeTab === 'create-conference' && (
          <CreateConferenceForm 
            onSuccess={(message) => showMessage('success', message)} 
            onError={(message) => showMessage('error', message)} 
          />
        )}

        {activeTab === 'create-gym-session' && (
          <CreateGymSessionForm onSuccess={(message) => showMessage('success', message)} />
        )}

        {activeTab === 'view-events' && (
          <ViewEvents />
        )}

        {activeTab === 'vendor-management' && (
          <VendorApplicationManagement />
        )}

        {activeTab === 'booth-management' && (
          <BoothApplicationManagement />
        )}

        {activeTab === 'guc-loyalty' && (
          <PartnersAdmin />
        )}

        {activeTab === 'access-control' && (
          <AccessControl />
        )}
      </div>
    </div>
  );
};

export default EventsDashboard;
