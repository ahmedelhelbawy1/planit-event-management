import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import GymSession from '../models/GymSession.js';

// Get attendee report
export const getAttendeeReport = async (req, res) => {
  try {
    // Only Admin or EventsOffice can access reports
    if (req.user.userType !== 'Admin' && req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Admin or Events Office can access reports'
      });
    }

    const { eventName, eventType, startDate, endDate } = req.query;

    // Build query filters
    let workshops = [];
    let trips = [];
    let bazaars = [];
    let gymSessions = [];

    // Fetch events based on type filter
    if (!eventType || eventType === 'workshop') {
      let workshopQuery = { status: 'published' };
      
      if (eventName) {
        workshopQuery.name = { $regex: eventName, $options: 'i' };
      }
      
      if (startDate || endDate) {
        workshopQuery.startDateTime = {};
        if (startDate) workshopQuery.startDateTime.$gte = new Date(startDate);
        if (endDate) workshopQuery.startDateTime.$lte = new Date(endDate);
      }
      
      workshops = await Workshop.find(workshopQuery)
        .select('name startDateTime endDateTime location registrations')
        .lean();
    }

    if (!eventType || eventType === 'trip') {
      let tripQuery = {};
      
      if (eventName) {
        tripQuery.name = { $regex: eventName, $options: 'i' };
      }
      
      if (startDate || endDate) {
        tripQuery.startDateTime = {};
        if (startDate) tripQuery.startDateTime.$gte = new Date(startDate);
        if (endDate) tripQuery.startDateTime.$lte = new Date(endDate);
      }
      
      trips = await Trip.find(tripQuery)
        .select('name startDateTime endDateTime location price registrations')
        .lean();
    }

    if (!eventType || eventType === 'bazaar') {
      let bazaarQuery = {};
      
      if (eventName) {
        bazaarQuery.name = { $regex: eventName, $options: 'i' };
      }
      
      if (startDate || endDate) {
        bazaarQuery.startDateTime = {};
        if (startDate) bazaarQuery.startDateTime.$gte = new Date(startDate);
        if (endDate) bazaarQuery.startDateTime.$lte = new Date(endDate);
      }
      
      bazaars = await Bazaar.find(bazaarQuery)
        .select('name startDateTime endDateTime location vendorApplications')
        .lean();
    }

    if (!eventType || eventType === 'gymsession') {
      let gymQuery = {};
      
      if (startDate || endDate) {
        gymQuery.date = {};
        if (startDate) gymQuery.date.$gte = new Date(startDate);
        if (endDate) gymQuery.date.$lte = new Date(endDate);
      }
      
      gymSessions = await GymSession.find(gymQuery)
        .select('type date time maxParticipants')
        .lean();
    }

    // Format the data
    const workshopData = workshops.map(w => ({
      eventId: w._id,
      eventName: w.name,
      eventType: 'Workshop',
      date: w.startDateTime,
      location: w.location,
      attendees: w.registrations ? w.registrations.length : 0
    }));

    const tripData = trips.map(t => ({
      eventId: t._id,
      eventName: t.name,
      eventType: 'Trip',
      date: t.startDateTime,
      location: t.location,
      attendees: t.registrations ? t.registrations.length : 0
    }));

    const bazaarData = bazaars.map(b => {
      const acceptedApps = b.vendorApplications.filter(app => app.status === 'accepted');
      const totalAttendees = acceptedApps.reduce((sum, app) => sum + (app.attendees ? app.attendees.length : 0), 0);
      
      return {
        eventId: b._id,
        eventName: b.name,
        eventType: 'Bazaar',
        date: b.startDateTime,
        location: b.location,
        attendees: totalAttendees
      };
    });

    const gymSessionData = gymSessions.map(g => ({
      eventId: g._id,
      eventName: `${g.type} Session`,
      eventType: 'Gym Session',
      date: g.date,
      location: 'GUC Gym',
      attendees: 0 // Gym sessions don't track registrations
    }));

    // Combine all events
    const allEvents = [...workshopData, ...tripData, ...bazaarData, ...gymSessionData];

    // Calculate totals
    const totalAttendees = allEvents.reduce((sum, event) => sum + event.attendees, 0);
    const totalEvents = allEvents.length;

    res.json({
      success: true,
      data: {
        events: allEvents,
        summary: {
          totalEvents,
          totalAttendees,
          averageAttendees: totalEvents > 0 ? (totalAttendees / totalEvents).toFixed(2) : 0
        }
      }
    });

  } catch (error) {
    console.error('Get attendee report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get sales report
export const getSalesReport = async (req, res) => {
  try {
    // Only Admin or EventsOffice can access reports
    if (req.user.userType !== 'Admin' && req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Admin or Events Office can access reports'
      });
    }

    const { eventType, startDate, endDate, sortOrder = 'desc' } = req.query;

    // Only workshops and trips have revenue (paid events)
    let workshops = [];
    let trips = [];

    if (!eventType || eventType === 'workshop') {
      let workshopQuery = { status: 'published' };
      
      if (startDate || endDate) {
        workshopQuery.startDateTime = {};
        if (startDate) workshopQuery.startDateTime.$gte = new Date(startDate);
        if (endDate) workshopQuery.startDateTime.$lte = new Date(endDate);
      }
      
      workshops = await Workshop.find(workshopQuery)
        .select('name startDateTime endDateTime location requiredBudget registrations')
        .lean();
    }

    if (!eventType || eventType === 'trip') {
      let tripQuery = {};
      
      if (startDate || endDate) {
        tripQuery.startDateTime = {};
        if (startDate) tripQuery.startDateTime.$gte = new Date(startDate);
        if (endDate) tripQuery.startDateTime.$lte = new Date(endDate);
      }
      
      trips = await Trip.find(tripQuery)
        .select('name startDateTime endDateTime location price registrations')
        .lean();
    }

    // Calculate revenue for workshops
    const workshopSales = workshops.map(w => {
      const paidRegistrations = w.registrations ? w.registrations.filter(r => r.amountPaid > 0) : [];
      const totalRevenue = paidRegistrations.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
      const ticketsSold = paidRegistrations.length;
      
      return {
        eventId: w._id,
        eventName: w.name,
        eventType: 'Workshop',
        date: w.startDateTime,
        location: w.location,
        ticketPrice: w.requiredBudget || 0,
        ticketsSold,
        totalRevenue
      };
    });

    // Calculate revenue for trips
    const tripSales = trips.map(t => {
      const paidRegistrations = t.registrations ? t.registrations.filter(r => r.amountPaid > 0) : [];
      const totalRevenue = paidRegistrations.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
      const ticketsSold = paidRegistrations.length;
      
      return {
        eventId: t._id,
        eventName: t.name,
        eventType: 'Trip',
        date: t.startDateTime,
        location: t.location,
        ticketPrice: t.price || 0,
        ticketsSold,
        totalRevenue
      };
    });

    // Combine and sort
    let allSales = [...workshopSales, ...tripSales];

    // Sort by revenue
    if (sortOrder === 'asc') {
      allSales.sort((a, b) => a.totalRevenue - b.totalRevenue);
    } else {
      allSales.sort((a, b) => b.totalRevenue - a.totalRevenue);
    }

    // Calculate totals
    const totalRevenue = allSales.reduce((sum, sale) => sum + sale.totalRevenue, 0);
    const totalTicketsSold = allSales.reduce((sum, sale) => sum + sale.ticketsSold, 0);
    const totalEvents = allSales.length;

    res.json({
      success: true,
      data: {
        sales: allSales,
        summary: {
          totalEvents,
          totalTicketsSold,
          totalRevenue,
          averageRevenuePerEvent: totalEvents > 0 ? (totalRevenue / totalEvents).toFixed(2) : 0
        }
      }
    });

  } catch (error) {
    console.error('Get sales report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

