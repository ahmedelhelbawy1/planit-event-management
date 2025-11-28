import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../services/api';
import './EventReports.css';

const EventReports = () => {
  const [activeTab, setActiveTab] = useState('attendees');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Attendee Report State
  const [attendeeReport, setAttendeeReport] = useState({ events: [], summary: {} });
  const [attendeeFilters, setAttendeeFilters] = useState({
    eventName: '',
    eventType: '',
    startDate: '',
    endDate: ''
  });

  // Sales Report State
  const [salesReport, setSalesReport] = useState({ sales: [], summary: {} });
  const [salesFilters, setSalesFilters] = useState({
    eventType: '',
    startDate: '',
    endDate: '',
    sortOrder: 'desc'
  });

  useEffect(() => {
    if (activeTab === 'attendees') {
      fetchAttendeeReport();
    } else {
      fetchSalesReport();
    }
  }, [activeTab]);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const fetchAttendeeReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await reportsAPI.getAttendeeReport(attendeeFilters, token);
      setAttendeeReport(response.data);
    } catch (error) {
      showMessage('error', error?.message || 'Failed to load attendee report');
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await reportsAPI.getSalesReport(salesFilters, token);
      setSalesReport(response.data);
    } catch (error) {
      showMessage('error', error?.message || 'Failed to load sales report');
    } finally {
      setLoading(false);
    }
  };

  const handleAttendeeFilterChange = (field, value) => {
    setAttendeeFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleSalesFilterChange = (field, value) => {
    setSalesFilters(prev => ({ ...prev, [field]: value }));
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return `${amount.toFixed(2)} EGP`;
  };

  return (
    <div className="event-reports">
      {/* Tab Navigation */}
      <div className="reports-tabs">
        <button
          className={`reports-tab ${activeTab === 'attendees' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendees')}
        >
          📊 Attendee Report
        </button>
        <button
          className={`reports-tab ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => setActiveTab('sales')}
        >
          💰 Sales Report
        </button>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Attendee Report */}
      {activeTab === 'attendees' && (
        <div className="report-container">
          {/* Filters */}
          <div className="filters-section">
            <h3>Filters</h3>
            <div className="filters-grid">
              <div className="filter-field">
                <label>Event Name</label>
                <input
                  type="text"
                  placeholder="Search by event name..."
                  value={attendeeFilters.eventName}
                  onChange={(e) => handleAttendeeFilterChange('eventName', e.target.value)}
                />
              </div>
              <div className="filter-field">
                <label>Event Type</label>
                <select
                  value={attendeeFilters.eventType}
                  onChange={(e) => handleAttendeeFilterChange('eventType', e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="workshop">Workshop</option>
                  <option value="trip">Trip</option>
                  <option value="bazaar">Bazaar</option>
                  <option value="gymsession">Gym Session</option>
                </select>
              </div>
              <div className="filter-field">
                <label>Start Date</label>
                <input
                  type="date"
                  value={attendeeFilters.startDate}
                  onChange={(e) => handleAttendeeFilterChange('startDate', e.target.value)}
                />
              </div>
              <div className="filter-field">
                <label>End Date</label>
                <input
                  type="date"
                  value={attendeeFilters.endDate}
                  onChange={(e) => handleAttendeeFilterChange('endDate', e.target.value)}
                />
              </div>
            </div>
            <button className="apply-filters-btn" onClick={fetchAttendeeReport}>
              Apply Filters
            </button>
          </div>

          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="summary-icon">📅</div>
              <div className="summary-content">
                <h4>Total Events</h4>
                <p className="summary-value">{attendeeReport.summary.totalEvents || 0}</p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">👥</div>
              <div className="summary-content">
                <h4>Total Attendees</h4>
                <p className="summary-value">{attendeeReport.summary.totalAttendees || 0}</p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">📊</div>
              <div className="summary-content">
                <h4>Average Attendees</h4>
                <p className="summary-value">{attendeeReport.summary.averageAttendees || 0}</p>
              </div>
            </div>
          </div>

          {/* Data Table */}
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Loading report...</p>
            </div>
          ) : (
            <div className="report-table-container">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th>Attendees</th>
                  </tr>
                </thead>
                <tbody>
                  {attendeeReport.events.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="no-data">No events found</td>
                    </tr>
                  ) : (
                    attendeeReport.events.map((event, index) => (
                      <tr key={index}>
                        <td className="event-name">{event.eventName}</td>
                        <td><span className="event-type-badge">{event.eventType}</span></td>
                        <td>{formatDate(event.date)}</td>
                        <td>{event.location}</td>
                        <td className="attendees-count">{event.attendees}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sales Report */}
      {activeTab === 'sales' && (
        <div className="report-container">
          {/* Filters */}
          <div className="filters-section">
            <h3>Filters</h3>
            <div className="filters-grid">
              <div className="filter-field">
                <label>Event Type</label>
                <select
                  value={salesFilters.eventType}
                  onChange={(e) => handleSalesFilterChange('eventType', e.target.value)}
                >
                  <option value="">All Types</option>
                  <option value="workshop">Workshop</option>
                  <option value="trip">Trip</option>
                </select>
              </div>
              <div className="filter-field">
                <label>Start Date</label>
                <input
                  type="date"
                  value={salesFilters.startDate}
                  onChange={(e) => handleSalesFilterChange('startDate', e.target.value)}
                />
              </div>
              <div className="filter-field">
                <label>End Date</label>
                <input
                  type="date"
                  value={salesFilters.endDate}
                  onChange={(e) => handleSalesFilterChange('endDate', e.target.value)}
                />
              </div>
              <div className="filter-field">
                <label>Sort By Revenue</label>
                <select
                  value={salesFilters.sortOrder}
                  onChange={(e) => handleSalesFilterChange('sortOrder', e.target.value)}
                >
                  <option value="desc">Highest to Lowest</option>
                  <option value="asc">Lowest to Highest</option>
                </select>
              </div>
            </div>
            <button className="apply-filters-btn" onClick={fetchSalesReport}>
              Apply Filters
            </button>
          </div>

          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <div className="summary-icon">📅</div>
              <div className="summary-content">
                <h4>Total Events</h4>
                <p className="summary-value">{salesReport.summary.totalEvents || 0}</p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">🎫</div>
              <div className="summary-content">
                <h4>Tickets Sold</h4>
                <p className="summary-value">{salesReport.summary.totalTicketsSold || 0}</p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">💰</div>
              <div className="summary-content">
                <h4>Total Revenue</h4>
                <p className="summary-value">{formatCurrency(salesReport.summary.totalRevenue || 0)}</p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">📊</div>
              <div className="summary-content">
                <h4>Avg Revenue/Event</h4>
                <p className="summary-value">{formatCurrency(parseFloat(salesReport.summary.averageRevenuePerEvent) || 0)}</p>
              </div>
            </div>
          </div>

          {/* Data Table */}
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Loading report...</p>
            </div>
          ) : (
            <div className="report-table-container">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Location</th>
                    <th>Ticket Price</th>
                    <th>Tickets Sold</th>
                    <th>Total Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReport.sales.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="no-data">No sales data found</td>
                    </tr>
                  ) : (
                    salesReport.sales.map((sale, index) => (
                      <tr key={index}>
                        <td className="event-name">{sale.eventName}</td>
                        <td><span className="event-type-badge">{sale.eventType}</span></td>
                        <td>{formatDate(sale.date)}</td>
                        <td>{sale.location}</td>
                        <td>{formatCurrency(sale.ticketPrice)}</td>
                        <td className="tickets-sold">{sale.ticketsSold}</td>
                        <td className="revenue">{formatCurrency(sale.totalRevenue)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EventReports;

