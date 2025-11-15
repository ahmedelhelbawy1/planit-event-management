import Court from '../models/Court.js';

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

    // Filter availability slots if date is provided
    let filteredCourts = courts;
    if (date) {
      const searchDate = new Date(date);
      filteredCourts = courts.map(court => {
        const courtObj = court.toObject();
        courtObj.availabilitySlots = courtObj.availabilitySlots.filter(slot => {
          const slotDate = new Date(slot.date);
          return slotDate.toDateString() === searchDate.toDateString();
        });
        return courtObj;
      });
    }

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


