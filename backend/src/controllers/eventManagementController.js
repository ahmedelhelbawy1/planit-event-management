import Bazaar from '../models/Bazaar.js';
import Trip from '../models/Trip.js';
import Workshop from '../models/Workshop.js';
import GymSession from '../models/GymSession.js';
import ExcelJS from 'exceljs';
import QRCode from 'qrcode';

// Helper function to get event model by type
const getEventModel = (eventType) => {
  switch (eventType) {
    case 'workshop': return Workshop;
    case 'trip': return Trip;
    case 'bazaar': return Bazaar;
    case 'gymsession': return GymSession;
    default: return null;
  }
};

// Export registrations to Excel (excludes conferences)
export const exportRegistrations = async (req, res) => {
  try {
    // Only Events Office can export registrations
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can export registrations'
      });
    }

    const { eventType, eventId } = req.params;

    // Conferences are excluded
    if (eventType === 'conference') {
      return res.status(400).json({
        success: false,
        message: 'Cannot export registrations for conferences'
      });
    }

    const EventModel = getEventModel(eventType);
    if (!EventModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    const event = await EventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event has registrations
    let registrations = [];
    if (eventType === 'bazaar') {
      // For bazaars, get vendor applications that are accepted
      registrations = event.vendorApplications
        .filter(app => app.status === 'accepted')
        .flatMap(app => 
          app.attendees.map(attendee => ({
            name: attendee.name,
            email: attendee.email,
            vendorId: app.vendor.toString(),
            boothSize: app.boothSize,
            appliedAt: app.appliedAt
          }))
        );
    } else {
      // For workshops, trips, gym sessions
      registrations = event.registrations || [];
    }

    if (registrations.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No registrations found for this event'
      });
    }

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registrations');

    // Add title and event info
    worksheet.mergeCells('A1:D1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = `Registrations for ${event.name}`;
    titleCell.font = { size: 16, bold: true };
    titleCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    worksheet.addRow(['Event Type:', eventType.toUpperCase()]);
    worksheet.addRow(['Event Name:', event.name]);
    worksheet.addRow(['Location:', event.location || 'N/A']);
    worksheet.addRow(['Start Date:', event.startDateTime ? new Date(event.startDateTime).toLocaleString() : 'N/A']);
    worksheet.addRow(['Total Registrations:', registrations.length]);
    worksheet.addRow([]);

    // Define columns based on event type
    if (eventType === 'bazaar') {
      worksheet.columns = [
        { header: 'Name', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Booth Size', key: 'boothSize', width: 15 },
        { header: 'Applied At', key: 'appliedAt', width: 20 }
      ];

      // Style header row
      const headerRow = worksheet.getRow(9);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '667EEA' }
      };

      // Add data
      registrations.forEach(reg => {
        worksheet.addRow({
          name: reg.name,
          email: reg.email,
          boothSize: reg.boothSize,
          appliedAt: new Date(reg.appliedAt).toLocaleString()
        });
      });
    } else {
      worksheet.columns = [
        { header: 'Name', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Student/Staff ID', key: 'studentStaffId', width: 20 },
        { header: 'Registered At', key: 'registeredAt', width: 20 },
        { header: 'Payment Method', key: 'paymentMethod', width: 15 },
        { header: 'Amount Paid', key: 'amountPaid', width: 15 }
      ];

      // Style header row
      const headerRow = worksheet.getRow(9);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '667EEA' }
      };

      // Add data
      registrations.forEach(reg => {
        worksheet.addRow({
          name: reg.name,
          email: reg.email,
          studentStaffId: reg.studentStaffId || 'N/A',
          registeredAt: new Date(reg.registeredAt).toLocaleString(),
          paymentMethod: reg.paymentMethod || 'free',
          amountPaid: reg.amountPaid || 0
        });
      });
    }

    // Set response headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${event.name.replace(/[^a-z0-9]/gi, '_')}_registrations.xlsx"`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Export registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update event user restrictions
export const updateEventRestrictions = async (req, res) => {
  try {
    // Only Events Office can update restrictions
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can update event restrictions'
      });
    }

    const { eventType, eventId } = req.params;
    const { userRestrictions } = req.body;

    // Validate userRestrictions
    if (!Array.isArray(userRestrictions)) {
      return res.status(400).json({
        success: false,
        message: 'User restrictions must be an array'
      });
    }

    const validUserTypes = ['Student', 'Staff', 'TeacherAssistant', 'Professor'];
    const invalidTypes = userRestrictions.filter(type => !validUserTypes.includes(type));
    
    if (invalidTypes.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid user types: ${invalidTypes.join(', ')}`
      });
    }

    const EventModel = getEventModel(eventType);
    if (!EventModel) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event type'
      });
    }

    const event = await EventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Update restrictions
    event.userRestrictions = userRestrictions;
    await event.save();

    res.json({
      success: true,
      message: 'Event restrictions updated successfully',
      data: {
        eventId: event._id,
        eventName: event.name,
        userRestrictions: event.userRestrictions
      }
    });

  } catch (error) {
    console.error('Update event restrictions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Generate QR code for external visitors (bazaars and career fairs)
export const generateQRCode = async (req, res) => {
  try {
    // Only Events Office can generate QR codes
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can generate QR codes'
      });
    }

    const { eventType, eventId } = req.params;

    // Only for bazaars (career fairs would also be bazaars in this system)
    if (eventType !== 'bazaar') {
      return res.status(400).json({
        success: false,
        message: 'QR codes can only be generated for bazaars and career fairs'
      });
    }

    const event = await Bazaar.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Bazaar not found'
      });
    }

    // For now, QR code links to google.com as requested
    const qrUrl = 'https://google.com';

    // Generate QR code as data URL
    const qrCodeDataUrl = await QRCode.toDataURL(qrUrl, {
      width: 500,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    res.json({
      success: true,
      message: 'QR code generated successfully',
      data: {
        qrCode: qrCodeDataUrl,
        url: qrUrl,
        eventName: event.name,
        eventId: event._id
      }
    });

  } catch (error) {
    console.error('Generate QR code error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all events for event management (with enhanced info)
export const getEventsForManagement = async (req, res) => {
  try {
    // Only Events Office can access this
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can access this endpoint'
      });
    }

    const [workshops, trips, bazaars, gymSessions] = await Promise.all([
      Workshop.find({})
        .select('name location startDateTime endDateTime registrations capacity userRestrictions status')
        .sort({ startDateTime: -1 }),
      Trip.find({})
        .select('name location startDateTime endDateTime registrations capacity userRestrictions price')
        .sort({ startDateTime: -1 }),
      Bazaar.find({})
        .select('name location startDateTime endDateTime vendorApplications userRestrictions')
        .sort({ startDateTime: -1 }),
      GymSession.find({})
        .select('date time type maxParticipants userRestrictions')
        .sort({ date: -1 })
    ]);

    // Add registration counts
    const workshopsWithCounts = workshops.map(w => ({
      ...w.toObject(),
      registrationCount: w.registrations ? w.registrations.length : 0,
      eventType: 'workshop'
    }));

    const tripsWithCounts = trips.map(t => ({
      ...t.toObject(),
      registrationCount: t.registrations ? t.registrations.length : 0,
      eventType: 'trip'
    }));

    const bazaarsWithCounts = bazaars.map(b => {
      const acceptedApps = b.vendorApplications.filter(app => app.status === 'accepted');
      const totalAttendees = acceptedApps.reduce((sum, app) => sum + (app.attendees ? app.attendees.length : 0), 0);
      return {
        ...b.toObject(),
        registrationCount: totalAttendees,
        vendorCount: acceptedApps.length,
        eventType: 'bazaar'
      };
    });

    const gymSessionsWithType = gymSessions.map(g => ({
      ...g.toObject(),
      registrationCount: 0, // Gym sessions don't have registrations in current schema
      eventType: 'gymsession'
    }));

    res.json({
      success: true,
      data: {
        workshops: workshopsWithCounts,
        trips: tripsWithCounts,
        bazaars: bazaarsWithCounts,
        gymSessions: gymSessionsWithType
      }
    });

  } catch (error) {
    console.error('Get events for management error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

