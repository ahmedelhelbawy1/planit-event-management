import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const fixWorkshopDates = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the workshop
    const workshop = await Workshop.findOne({ name: 'Advanced Research Methods - Staff Only' });
    
    if (!workshop) {
      console.log('Workshop not found!');
      process.exit(1);
    }

    // Update dates to be in the future
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(now.getDate() + 30); // 30 days from now
    
    workshop.startDateTime = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000); // 25 days from now
    workshop.endDateTime = new Date(now.getTime() + 26 * 24 * 60 * 60 * 1000); // 26 days from now
    workshop.registrationDeadline = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000); // 20 days from now

    await workshop.save();
    
    console.log('\n✅ Successfully updated workshop dates:');
    console.log(`📝 Name: ${workshop.name}`);
    console.log(`🔒 Restricted to: ${workshop.accessControl.allowedUserTypes.join(', ')}`);
    console.log(`📅 Start: ${workshop.startDateTime.toLocaleString()}`);
    console.log(`📅 End: ${workshop.endDateTime.toLocaleString()}`);
    console.log(`📅 Registration Deadline: ${workshop.registrationDeadline.toLocaleString()}`);
    
    // Check if registration should be open
    const now2 = new Date();
    const isRegistrationOpen = now2 < workshop.registrationDeadline;
    
    console.log(`\n📅 Registration Status:`);
    console.log(`Current Time: ${now2.toLocaleString()}`);
    console.log(`Registration Open: ${isRegistrationOpen}`);
    
    console.log('\nTest this workshop:');
    console.log('1. Login as Staff - should see registration button');
    console.log('2. Login as Student/TA/Professor/Vendor - should NOT see registration button');
    console.log('3. The workshop should show "🔒 Restricted" badge');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

fixWorkshopDates();
