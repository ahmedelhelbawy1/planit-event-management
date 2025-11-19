import VendorPoll from '../models/VendorPoll.js';
import PlatformBoothApplication from '../models/PlatformBoothApplication.js';
import { sendNotification } from './notificationController.js';

// Create a new vendor poll for conflicting booth applications
export const createVendorPoll = async (req, res) => {
  try {
    console.log('Create poll request body:', req.body);
    console.log('User:', req.user);
    
    const { title, description, conflictingApplicationIds, endsAt } = req.body;

    // Validate that user is Events Office
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can create vendor polls'
      });
    }

    // Validate conflicting applications
    console.log('Looking for applications with IDs:', conflictingApplicationIds);
    const applications = await PlatformBoothApplication.find({
      _id: { $in: conflictingApplicationIds },
      status: 'pending'
    }).populate('vendor', 'username firstName lastName');

    if (applications.length !== conflictingApplicationIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Some applications not found or not in pending status'
      });
    }

    // Check for overlapping durations and locations
    const hasConflicts = applications.some(app1 => 
      applications.some(app2 => 
        app1._id.toString() !== app2._id.toString() &&
        app1.boothLocation === app2.boothLocation &&
        ((app1.startDate <= app2.endDate && app1.endDate >= app2.startDate))
      )
    );

    if (!hasConflicts) {
      return res.status(400).json({
        success: false,
        message: 'Applications do not have conflicts in location and time'
      });
    }

    const conflictingApplications = applications.map(app => ({
      application: app._id,
      vendorName: `${app.vendor.firstName} ${app.vendor.lastName}`,
      boothLocation: app.boothLocation,
      boothSize: app.boothSize,
      duration: app.duration,
      startDate: app.startDate,
      endDate: app.endDate
    }));

    const poll = new VendorPoll({
      title,
      description,
      conflictingApplications,
      createdBy: req.user.id,
      endsAt: new Date(endsAt)
    });

    await poll.save();

    // TODO: Fix notification system later
    // Send notifications to all users about the new poll
    // await sendNotification({
    //   title: 'New Vendor Booth Poll Available',
    //   message: `Vote for vendor booth selection: ${title}`,
    //   type: 'poll',
    //   recipients: ['all'], // Send to all users
    //   data: { pollId: poll._id }
    // });

    console.log('Poll created successfully:', poll._id);

    res.status(201).json({
      success: true,
      message: 'Vendor poll created successfully',
      data: {
        poll
      }
    });
  } catch (error) {
    console.error('Create vendor poll error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get all active polls
export const getActivePolls = async (req, res) => {
  try {
    const polls = await VendorPoll.find({
      status: 'active',
      endsAt: { $gt: new Date() }
    })
    .populate('conflictingApplications.application', 'vendor attendees startDate endDate')
    .populate('conflictingApplications.application.vendor', 'username firstName lastName email companyName')
    .populate('createdBy', 'username firstName lastName')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        polls
      }
    });
  } catch (error) {
    console.error('Get active polls error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get a specific poll with voting details
export const getPollById = async (req, res) => {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findById(id)
      .populate('conflictingApplications.application', 'vendor attendees startDate endDate')
      .populate('conflictingApplications.application.vendor', 'username firstName lastName email companyName')
      .populate('votes.user', 'username firstName lastName')
      .populate('createdBy', 'username firstName lastName');

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    // Check if current user has voted
    const userVote = poll.votes.find(vote => 
      vote.user._id.toString() === req.user.id
    );

    res.json({
      success: true,
      data: {
        poll,
        userVote,
        hasVoted: !!userVote
      }
    });
  } catch (error) {
    console.error('Get poll by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Vote in a poll
export const voteInPoll = async (req, res) => {
  try {
    console.log('Vote request - params:', req.params);
    console.log('Vote request - body:', req.body);
    console.log('Vote request - user:', req.user);
    
    const { pollId } = req.params;
    const { selectedApplicationId } = req.body;

    console.log('Processing vote for pollId:', pollId, 'selectedApplicationId:', selectedApplicationId);

    // Validate that user can vote (students, staff, professors, TAs)
    const allowedUserTypes = ['Student', 'Staff', 'Professor', 'TeacherAssistant'];
    if (!allowedUserTypes.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Only students, staff, professors, and TAs can vote'
      });
    }

    const poll = await VendorPoll.findById(pollId);

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    if (poll.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Poll is no longer active'
      });
    }

    if (new Date() > poll.endsAt) {
      return res.status(400).json({
        success: false,
        message: 'Poll has ended'
      });
    }

    // Check if the selected application is in the conflicting applications
    const isValidApplication = poll.conflictingApplications.some(
      ca => ca.application.toString() === selectedApplicationId
    );

    if (!isValidApplication) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application selection'
      });
    }

    // Check if user has already voted
    const existingVoteIndex = poll.votes.findIndex(
      vote => vote.user.toString() === req.user.id
    );

    if (existingVoteIndex !== -1) {
      // Update existing vote
      poll.votes[existingVoteIndex].selectedApplication = selectedApplicationId;
      poll.votes[existingVoteIndex].votedAt = new Date();
    } else {
      // Add new vote
      poll.votes.push({
        user: req.user.id,
        selectedApplication: selectedApplicationId,
        votedAt: new Date()
      });
    }

    await poll.save();

    res.json({
      success: true,
      message: 'Vote submitted successfully',
      data: {
        poll
      }
    });
  } catch (error) {
    console.error('Vote in poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get poll results (for Events Office)
export const getPollResults = async (req, res) => {
  try {
    const { id } = req.params;

    // Only Events Office can see detailed results
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can view poll results'
      });
    }

    const poll = await VendorPoll.findById(id)
      .populate('conflictingApplications.application', 'vendor attendees')
      .populate('conflictingApplications.application.vendor', 'username firstName lastName')
      .populate('votes.user', 'username firstName lastName userType')
      .populate('createdBy', 'username firstName lastName');

    if (!poll) {
      return res.status(404).json({
        success: false,
        message: 'Poll not found'
      });
    }

    // Count votes for each application
    const voteCounts = {};
    poll.conflictingApplications.forEach(ca => {
      voteCounts[ca.application._id.toString()] = {
        application: ca.application,
        vendorName: ca.vendorName,
        votes: 0,
        voters: []
      };
    });

    poll.votes.forEach(vote => {
      const appId = vote.selectedApplication.toString();
      if (voteCounts[appId]) {
        voteCounts[appId].votes++;
        voteCounts[appId].voters.push({
          user: vote.user,
          votedAt: vote.votedAt
        });
      }
    });

    const results = Object.values(voteCounts).sort((a, b) => b.votes - a.votes);

    res.json({
      success: true,
      data: {
        poll,
        results,
        totalVotes: poll.votes.length
      }
    });
  } catch (error) {
    console.error('Get poll results error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Close poll and process winner
export const closePoll = async (req, res) => {
  try {
    const { id } = req.params;

    // Only Events Office can close polls
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can close polls'
      });
    }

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

    // Count votes to determine winner
    const voteCounts = {};
    poll.votes.forEach(vote => {
      const appId = vote.selectedApplication.toString();
      voteCounts[appId] = (voteCounts[appId] || 0) + 1;
    });

    if (Object.keys(voteCounts).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No votes were cast in this poll'
      });
    }

    // Find winning application
    let maxVotes = 0;
    let winningApplicationId = null;
    
    for (const [appId, votes] of Object.entries(voteCounts)) {
      if (votes > maxVotes) {
        maxVotes = votes;
        winningApplicationId = appId;
      }
    }

    // Update poll
    poll.status = 'closed';
    poll.winningApplication = winningApplicationId;
    poll.processedAt = new Date();
    await poll.save();

    // Update the winning application status to accepted
    await PlatformBoothApplication.findByIdAndUpdate(
      winningApplicationId,
      { 
        status: 'accepted',
        reviewedBy: req.user.id,
        reviewedAt: new Date()
      }
    );

    // Reject other applications
    const otherApplicationIds = poll.conflictingApplications
      .map(ca => ca.application.toString())
      .filter(appId => appId !== winningApplicationId);

    await PlatformBoothApplication.updateMany(
      { _id: { $in: otherApplicationIds } },
      { 
        status: 'rejected',
        reviewedBy: req.user.id,
        reviewedAt: new Date(),
        rejectionReason: 'Lost in vendor selection poll'
      }
    );

    // Send notification about poll results
    await sendNotification({
      title: 'Vendor Booth Poll Results',
      message: `The poll "${poll.title}" has been completed. The winning vendor has been selected.`,
      type: 'poll_result',
      recipients: ['all'],
      data: { pollId: poll._id }
    });

    res.json({
      success: true,
      message: 'Poll closed successfully',
      data: {
        poll,
        winningApplicationId,
        totalVotes: poll.votes.length,
        winningVotes: maxVotes
      }
    });
  } catch (error) {
    console.error('Close poll error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get all polls (for Events Office)
export const getAllPolls = async (req, res) => {
  try {
    // Only Events Office can view all polls
    if (req.user.userType !== 'EventsOffice') {
      return res.status(403).json({
        success: false,
        message: 'Only Events Office can view all polls'
      });
    }

    const polls = await VendorPoll.find()
      .populate('conflictingApplications.application', 'vendor attendees startDate endDate')
      .populate('conflictingApplications.application.vendor', 'username firstName lastName email companyName')
      .populate('createdBy', 'username firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: {
        polls
      }
    });
  } catch (error) {
    console.error('Get all polls error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
