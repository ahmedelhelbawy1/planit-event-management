import Court from '../models/Court.js';
import CourtReservation from '../models/CourtReservation.js';

// Get all courts with their availability
export const getCourts = async (req, res) => {
  try {
    const { type, date } = req.query;
    
    let query = {};
    
    // Filter by type if provided
    if (type && ['Basketball', 'Tennis', 'Football'].includes(type)) {
      query.type = type;
    }

    const courts = await Court.find(query).sort({ type: 1, name: 1 });

    // Get all active reservations to check availability
    const dateFilter = date 
      ? { 
          $gte: new Date(new Date(date).setHours(0, 0, 0, 0)), 
          $lt: new Date(new Date(date).setHours(23, 59, 59, 999)) 
        }
      : { $gte: new Date().setHours(0, 0, 0, 0) };
    
    const activeReservations = await CourtReservation.find({
      status: 'active',
      date: dateFilter
    }).select('court date startTime endTime');

    // Create a map of reserved slots
    const reservedSlotsMap = {};
    activeReservations.forEach(reservation => {
      const reservationDate = new Date(reservation.date);
      const dateKey = reservationDate.toISOString().split('T')[0];
      const key = `${reservation.court.toString()}_${dateKey}_${reservation.startTime}_${reservation.endTime}`;
      reservedSlotsMap[key] = true;
    });

    // Map courts with time slots and mark reserved slots
    let filteredCourts = courts.map(court => {
      const courtObj = court.toObject();
      
      // Convert timeSlots to availabilitySlots format for the selected date (or today if no date)
      const selectedDate = date ? new Date(date) : new Date();
      const dateKey = selectedDate.toISOString().split('T')[0];
      
      // Create availability slots from time slots for the selected date
      courtObj.availabilitySlots = (courtObj.timeSlots || []).map(slot => {
        const key = `${court._id.toString()}_${dateKey}_${slot.startTime}_${slot.endTime}`;
        const isReserved = reservedSlotsMap[key] || false;
        
        return {
          date: selectedDate,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: !isReserved,
          isReserved: isReserved
        };
      });

      return courtObj;
    });

    res.json({
      success: true,
      data: { courts: filteredCourts }
    });

  } catch (error) {
    console.error('Get courts error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get a single court by ID
export const getCourtById = async (req, res) => {
  try {
    const { id } = req.params;

    const court = await Court.findById(id);

    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    res.json({
      success: true,
      data: { court }
    });

  } catch (error) {
    console.error('Get court by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Reserve a court slot
export const reserveCourt = async (req, res) => {
  try {
    // Only students can reserve courts
    if (req.user.userType !== 'Student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can reserve courts'
      });
    }

    const { courtId, date, startTime, endTime } = req.body;

    if (!courtId || !date || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Court ID, date, start time, and end time are required'
      });
    }

    // Verify court exists
    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({
        success: false,
        message: 'Court not found'
      });
    }

    // Parse reservation date
    const reservationDate = new Date(date);

    // Check if the slot exists in court's time slots (courts have fixed time slots, not date-specific)
    const slotExists = court.timeSlots.some(slot => 
      slot.startTime === startTime && slot.endTime === endTime
    );

    if (!slotExists) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is not available for this court'
      });
    }

    // Check if slot is already reserved
    const existingReservation = await CourtReservation.findOne({
      court: courtId,
      date: reservationDate,
      startTime,
      endTime,
      status: 'active'
    });

    if (existingReservation) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already reserved'
      });
    }

    // Check if date is in the past
    if (reservationDate < new Date().setHours(0, 0, 0, 0)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot reserve courts in the past'
      });
    }

    // Create reservation
    const reservation = new CourtReservation({
      student: req.user.id,
      court: courtId,
      date: reservationDate,
      startTime,
      endTime
    });

    await reservation.save();
    await reservation.populate('court', 'name type location');

    res.status(201).json({
      success: true,
      message: 'Court reserved successfully',
      data: { reservation }
    });

  } catch (error) {
    console.error('Reserve court error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already reserved'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get my reservations
export const getMyReservations = async (req, res) => {
  try {
    // Only students can view their reservations
    if (req.user.userType !== 'Student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can view reservations'
      });
    }

    const reservations = await CourtReservation.find({
      student: req.user.id,
      status: 'active'
    })
      .populate('court', 'name type location')
      .sort({ date: 1, startTime: 1 });

    // Separate upcoming and past reservations
    const now = new Date();
    const upcoming = reservations.filter(r => {
      const reservationDateTime = new Date(r.date);
      const [hours, minutes] = r.startTime.split(':');
      reservationDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      return reservationDateTime >= now;
    });

    const past = reservations.filter(r => {
      const reservationDateTime = new Date(r.date);
      const [hours, minutes] = r.startTime.split(':');
      reservationDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      return reservationDateTime < now;
    });

    res.json({
      success: true,
      data: {
        upcoming,
        past
      }
    });

  } catch (error) {
    console.error('Get my reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Cancel a reservation
export const cancelReservation = async (req, res) => {
  try {
    // Only students can cancel their reservations
    if (req.user.userType !== 'Student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can cancel reservations'
      });
    }

    const { reservationId } = req.params;

    const reservation = await CourtReservation.findById(reservationId);

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      });
    }

    // Check if reservation belongs to the student
    if (reservation.student.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own reservations'
      });
    }

    // Check if reservation is already cancelled
    if (reservation.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Reservation is already cancelled'
      });
    }

    // Cancel reservation
    reservation.status = 'cancelled';
    reservation.cancelledAt = new Date();
    await reservation.save();

    res.json({
      success: true,
      message: 'Reservation cancelled successfully',
      data: { reservation }
    });

  } catch (error) {
    console.error('Cancel reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};


