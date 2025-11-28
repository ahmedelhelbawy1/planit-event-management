import VendorPoll from '../models/VendorPoll.js';
import User from '../models/User.js';
import Joi from 'joi';

// Validation schema for creating a poll
const pollSchema = Joi.object({
  title: Joi.string().required().max(200),
  description: Joi.string().required().max(1000),
  duration: Joi.object({
    startDate: Joi.date().required(),
    endDate: Joi.date().required().greater(Joi.ref('startDate'))
  }).required(),
  location: Joi.string().required().valid(
    'north-1', 'north-2', 'north-3', 'east-1', 'east-2', 'east-3',
    'south-1', 'south-2', 'south-3', 'west-1', 'west-2', 'west-3'
  ),
  vendors: Joi.array().items(Joi.string()).min(2).required(),
  pollDeadline: Joi.date().required()
});

// @desc    Create vendor poll (INTERNAL - only called automatically when conflicts occur)
// @route   POST /api/vendor-polls
// @access  Internal (not exposed to frontend)
export const createVendorPoll = async (req, res) => {
  // This endpoint is disabled - polls are only created automatically when conflicts occur
  return res.status(403).json({
    success: false,
    message: 'Polls can only be created automatically when two vendors apply for the same booth at the same duration'
  });
};

// @desc    Get all vendor polls
// @route   GET /api/vendor-polls
// @access  Public (authenticated)
export const getVendorPolls = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    const polls = await VendorPoll.find(query)
      .populate('vendors', 'companyName email logo')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    // Calculate vote results for each poll
    const pollsWithResults = polls.map(poll => {
      const pollObj = poll.toObject();
      const voteResults = {};
      const totalVotes = poll.votes.length;

      poll.vendors.forEach(vendor => {
        const vendorVotes = poll.votes.filter(
          vote => vote.vendor.toString() === vendor._id.toString()
        ).length;
        voteResults[vendor._id.toString()] = {
          count: vendorVotes,
          percentage: totalVotes > 0 ? ((vendorVotes / totalVotes) * 100).toFixed(1) : 0
        };
      });

      pollObj.voteResults = voteResults;
      pollObj.totalVotes = totalVotes;
      
      // Check if current user has voted
      if (req.user) {
        const userVote = poll.votes.find(
          vote => vote.user.toString() === req.user.id
        );
        pollObj.userVoted = !!userVote;
        pollObj.userVotedFor = userVote ? userVote.vendor.toString() : null;
      }

      return pollObj;
    });

    res.json({
      success: true,
      data: { polls: pollsWithResults }
    });

  } catch (error) {
    console.error('Get vendor polls error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get single vendor poll
// @route   GET /api/vendor-polls/:id
// @access  Public (authenticated)
export const getVendorPoll = async (req, res) => {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findById(id)
      .populate('vendors', 'companyName email logo')
      .populate('createdBy', 'firstName lastName');

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    const pollObj = poll.toObject();
    const voteResults = {};
    const totalVotes = poll.votes.length;

    poll.vendors.forEach(vendor => {
      const vendorVotes = poll.votes.filter(
        vote => vote.vendor.toString() === vendor._id.toString()
      ).length;
      voteResults[vendor._id.toString()] = {
        count: vendorVotes,
        percentage: totalVotes > 0 ? ((vendorVotes / totalVotes) * 100).toFixed(1) : 0
      };
    });

    pollObj.voteResults = voteResults;
    pollObj.totalVotes = totalVotes;

    // Check if current user has voted
    if (req.user) {
      const userVote = poll.votes.find(
        vote => vote.user.toString() === req.user.id
      );
      pollObj.userVoted = !!userVote;
      pollObj.userVotedFor = userVote ? userVote.vendor.toString() : null;
    }

    res.json({
      success: true,
      data: { poll: pollObj }
    });

  } catch (error) {
    console.error('Get vendor poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Vote on vendor poll
// @route   POST /api/vendor-polls/:id/vote
// @access  Protected (Student/Staff/TA/Professor)
export const voteOnPoll = async (req, res) => {
  try {
    const { id } = req.params;
    const { vendorId } = req.body;
    const userId = req.user.id;

    if (!vendorId) {
      return res.status(400).json({
        success: false,
        message: 'Vendor ID is required'
      });
    }

    const poll = await VendorPoll.findById(id);

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    // Check if poll is active
    if (poll.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'This poll is closed'
      });
    }

    // Check if poll deadline has passed
    if (new Date() > poll.pollDeadline) {
      poll.status = 'closed';
      poll.closedAt = new Date();
      await poll.save();
      
      return res.status(400).json({
        success: false,
        message: 'Poll deadline has passed'
      });
    }

    // Check if vendor is in the poll
    if (!poll.vendors.some(v => v.toString() === vendorId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vendor for this poll'
      });
    }

    // Check if user has already voted
    const existingVote = poll.votes.find(
      vote => vote.user.toString() === userId
    );

    if (existingVote) {
      return res.status(400).json({
        success: false,
        message: 'You have already voted on this poll'
      });
    }

    // Add vote
    poll.votes.push({
      user: userId,
      vendor: vendorId
    });

    await poll.save();

    res.json({
      success: true,
      message: 'Vote recorded successfully'
    });

  } catch (error) {
    console.error('Vote on poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Close vendor poll
// @route   POST /api/vendor-polls/:id/close
// @access  Protected (Events Office)
export const closePoll = async (req, res) => {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findById(id);

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    if (poll.status === 'closed') {
      return res.status(400).json({
        success: false,
        message: 'Poll is already closed'
      });
    }

    poll.status = 'closed';
    poll.closedAt = new Date();
    await poll.save();

    res.json({
      success: true,
      message: 'Poll closed successfully',
      data: { poll }
    });

  } catch (error) {
    console.error('Close poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Delete vendor poll
// @route   DELETE /api/vendor-polls/:id
// @access  Protected (Events Office)
export const deletePoll = async (req, res) => {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findByIdAndDelete(id);

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    res.json({
      success: true,
      message: 'Poll deleted successfully'
    });

  } catch (error) {
    console.error('Delete poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Get all vendors (for poll creation)
// @route   GET /api/vendor-polls/vendors/verified
// @access  Protected (Events Office)
export const getVerifiedVendors = async (req, res) => {
  try {
    // Return all vendors (not just verified) - removed verification filters
    const vendors = await User.find({
      userType: 'Vendor',
      isActive: true,
      isBlocked: false
    }).select('companyName email logo');

    res.json({
      success: true,
      data: { vendors }
    });

  } catch (error) {
    console.error('Get vendors error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// @desc    Create poll automatically (internal function, not a route)
// @access  Internal only - called when two vendors apply for same booth/duration
export const createPollAutomatically = async (vendor1Id, vendor2Id, boothLocation, startDate, endDate, eventsOfficeId) => {
  try {
    // Calculate poll deadline (3 days from now)
    const pollDeadline = new Date();
    pollDeadline.setDate(pollDeadline.getDate() + 3);

    // Format dates for poll title
    const formatDateForTitle = (date) => {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // Get vendor names for description
    const vendor1 = await User.findById(vendor1Id).select('companyName');
    const vendor2 = await User.findById(vendor2Id).select('companyName');

    if (!vendor1 || !vendor2) {
      throw new Error('One or both vendors not found');
    }

    // Create poll with both vendors
    const poll = await VendorPoll.create({
      title: `Booth Selection: ${boothLocation} (${formatDateForTitle(startDate)} - ${formatDateForTitle(endDate)})`,
      description: `Two vendors (${vendor1.companyName} and ${vendor2.companyName}) have applied for the same booth location and time period. Vote to decide which vendor should get the booth.`,
      duration: {
        startDate: startDate,
        endDate: endDate
      },
      location: boothLocation,
      vendors: [vendor1Id, vendor2Id],
      pollDeadline: pollDeadline,
      createdBy: eventsOfficeId,
      status: 'active'
    });

    await poll.populate('vendors', 'companyName email');
    await poll.populate('createdBy', 'firstName lastName');

    return poll;
  } catch (error) {
    console.error('Create poll automatically error:', error);
    throw error;
  }
};

