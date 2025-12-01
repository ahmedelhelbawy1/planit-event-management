import cron from 'node-cron';
import Workshop from '../models/Workshop.js';
import Trip from '../models/Trip.js';
import GymSession from '../models/GymSession.js';
import User from '../models/User.js';
import { notifyEventParticipants } from '../controllers/notificationController.js';
import { sendWorkshopCertificateEmail } from './emailService.js';

// Track which events we've already sent reminders for to avoid duplicates
const sentReminders = {
  '24h': new Set(),
  '1h': new Set()
};

// Track which workshops have had certificates sent
const sentCertificates = new Set();

// Helper function to check and send reminders for workshops
const checkWorkshopReminders = async () => {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
    const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    // Find workshops starting in approximately 24 hours
    const workshops24h = await Workshop.find({
      status: 'published',
      startDateTime: {
        $gte: in24Hours,
        $lte: in25Hours
      }
    });

    // Find workshops starting in approximately 1 hour
    const workshops1h = await Workshop.find({
      status: 'published',
      startDateTime: {
        $gte: in1Hour,
        $lte: in2Hours
      }
    });

    // Send 24-hour reminders
    for (const workshop of workshops24h) {
      const reminderKey = `${workshop._id}-24h`;
      if (!sentReminders['24h'].has(reminderKey) && workshop.registrations.length > 0) {
        await notifyEventParticipants(
          'workshop',
          workshop._id,
          'event_reminder_24h',
          '📅 Reminder: Workshop Tomorrow!',
          `Don't forget! "${workshop.name}" starts tomorrow at ${workshop.location}. Be there!`
        );
        sentReminders['24h'].add(reminderKey);
        console.log(`Sent 24h reminder for workshop: ${workshop.name}`);
      }
    }

    // Send 1-hour reminders
    for (const workshop of workshops1h) {
      const reminderKey = `${workshop._id}-1h`;
      if (!sentReminders['1h'].has(reminderKey) && workshop.registrations.length > 0) {
        await notifyEventParticipants(
          'workshop',
          workshop._id,
          'event_reminder_1h',
          '⏰ Reminder: Workshop Starting Soon!',
          `"${workshop.name}" is starting in 1 hour at ${workshop.location}. Get ready!`
        );
        sentReminders['1h'].add(reminderKey);
        console.log(`Sent 1h reminder for workshop: ${workshop.name}`);
      }
    }

  } catch (error) {
    console.error('Error checking workshop reminders:', error);
  }
};

// Helper function to check and send reminders for trips
const checkTripReminders = async () => {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
    const in25Hours = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    // Find trips starting in approximately 24 hours
    const trips24h = await Trip.find({
      startDateTime: {
        $gte: in24Hours,
        $lte: in25Hours
      }
    });

    // Find trips starting in approximately 1 hour
    const trips1h = await Trip.find({
      startDateTime: {
        $gte: in1Hour,
        $lte: in2Hours
      }
    });

    // Send 24-hour reminders
    for (const trip of trips24h) {
      const reminderKey = `${trip._id}-24h`;
      if (!sentReminders['24h'].has(reminderKey) && trip.registrations.length > 0) {
        await notifyEventParticipants(
          'trip',
          trip._id,
          'event_reminder_24h',
          '🌍 Reminder: Trip Tomorrow!',
          `Get ready! Your trip to "${trip.location}" starts tomorrow. Don't forget to pack!`
        );
        sentReminders['24h'].add(reminderKey);
        console.log(`Sent 24h reminder for trip: ${trip.name}`);
      }
    }

    // Send 1-hour reminders
    for (const trip of trips1h) {
      const reminderKey = `${trip._id}-1h`;
      if (!sentReminders['1h'].has(reminderKey) && trip.registrations.length > 0) {
        await notifyEventParticipants(
          'trip',
          trip._id,
          'event_reminder_1h',
          '✈️ Reminder: Trip Starting Soon!',
          `Your trip to "${trip.location}" is starting in 1 hour! Time to head to the meeting point.`
        );
        sentReminders['1h'].add(reminderKey);
        console.log(`Sent 1h reminder for trip: ${trip.name}`);
      }
    }

  } catch (error) {
    console.error('Error checking trip reminders:', error);
  }
};

// Helper function to check and send certificates for finished workshops
const checkWorkshopCertificates = async () => {
  try {
    const now = new Date();
    // Find workshops that ended in the last 24 hours (to catch workshops that just finished)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    // Find workshops that have ended and are published
    const finishedWorkshops = await Workshop.find({
      status: 'published',
      endDateTime: {
        $lte: now,
        $gte: oneDayAgo // Only check workshops that ended in the last 24 hours
      }
    }).populate('professorsParticipating', 'firstName lastName username');

    for (const workshop of finishedWorkshops) {
      const certificateKey = `cert-${workshop._id}`;
      
      // Skip if certificates already sent for this workshop
      if (sentCertificates.has(certificateKey)) {
        continue;
      }

      // Only send certificates if there are registrations
      if (!workshop.registrations || workshop.registrations.length === 0) {
        continue;
      }

      console.log(`📜 Processing certificates for finished workshop: ${workshop.name}`);
      
      // Get all registered students (users with userId)
      const studentRegistrations = workshop.registrations.filter(reg => reg.userId);
      
      if (studentRegistrations.length === 0) {
        console.log(`   No student registrations found for ${workshop.name}`);
        sentCertificates.add(certificateKey); // Mark as processed even if no students
        continue;
      }

      // Get user details for all registered students
      const studentIds = studentRegistrations.map(reg => reg.userId);
      const students = await User.find({ 
        _id: { $in: studentIds },
        userType: 'Student' // Only send to students
      });

      let certificatesSent = 0;
      for (const student of students) {
        try {
          await sendWorkshopCertificateEmail(student, workshop);
          certificatesSent++;
        } catch (emailError) {
          console.error(`Failed to send certificate to ${student.email}:`, emailError);
          // Continue sending to other students even if one fails
        }
      }

      if (certificatesSent > 0) {
        console.log(`✅ Sent ${certificatesSent} certificate(s) for workshop: ${workshop.name}`);
        sentCertificates.add(certificateKey);
      } else {
        console.log(`   No certificates sent for ${workshop.name} (no students found)`);
        sentCertificates.add(certificateKey); // Mark as processed
      }
    }

  } catch (error) {
    console.error('Error checking workshop certificates:', error);
  }
};

// Main reminder check function
const checkReminders = async () => {
  console.log('Checking for event reminders...', new Date().toISOString());
  await checkWorkshopReminders();
  await checkTripReminders();
  await checkWorkshopCertificates();
};

// Initialize the reminder scheduler
export const startReminderScheduler = () => {
  // Run every hour at the top of the hour
  cron.schedule('0 * * * *', checkReminders);
  
  console.log('✅ Reminder scheduler started - checking every hour');
  
  // Optional: Run once immediately on startup for testing
  // checkReminders();
};

// Clean up old reminder keys every day to prevent memory buildup
cron.schedule('0 0 * * *', () => {
  console.log('Clearing old reminder cache...');
  sentReminders['24h'].clear();
  sentReminders['1h'].clear();
  // Keep certificate tracking but could clear very old ones if needed
  // For now, we keep them to ensure certificates are only sent once
});

export default { startReminderScheduler };

