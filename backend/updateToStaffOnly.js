import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const updateToStaffOnly = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the workshop
    const workshop = await Workshop.findOne({ name: 'Advanced Research Methods - Staff Only' });
    
    if (!workshop) {
      console.log('Workshop not found!');
      process.exit(1);
    }

    // Update to allow ONLY Staff
    workshop.accessControl = {
      isRestricted: true,
      allowedUserTypes: ['Staff']  // Only Staff can register
    };

    await workshop.save();
    
    console.log('\n✅ Successfully updated workshop to Staff Only:');
    console.log(`📝 Name: ${workshop.name}`);
    console.log(`📍 Location: ${workshop.location}`);
    console.log(`📅 Start: ${workshop.startDateTime.toLocaleString()}`);
    console.log(`🔒 Restricted to: ${workshop.accessControl.allowedUserTypes.join(', ')}`);
    console.log(`✅ Staff CAN register for this workshop`);
    console.log(`❌ Student/TA/Professor/Vendor CANNOT register`);
    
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

updateToStaffOnly();
