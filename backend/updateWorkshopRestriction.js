import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const updateWorkshopRestriction = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the restricted workshop we just created
    const workshop = await Workshop.findOne({ name: 'Advanced Research Methods - Staff Only' });
    
    if (!workshop) {
      console.log('Workshop not found!');
      process.exit(1);
    }

    // Update to allow everyone except Staff
    workshop.accessControl = {
      isRestricted: true,
      allowedUserTypes: ['Student', 'TeacherAssistant', 'Professor', 'Vendor']  // Everyone except Staff
    };

    await workshop.save();
    
    console.log('\n✅ Successfully updated workshop restriction:');
    console.log(`📝 Name: ${workshop.name}`);
    console.log(`📍 Location: ${workshop.location}`);
    console.log(`📅 Start: ${workshop.startDateTime.toLocaleString()}`);
    console.log(`🔒 Restricted to: ${workshop.accessControl.allowedUserTypes.join(', ')}`);
    console.log(`🚫 Staff CANNOT register for this workshop`);
    console.log(`✅ Student/TA/Professor/Vendor CAN register`);
    
    console.log('\nTest this workshop:');
    console.log('1. Login as Staff - should NOT see registration button');
    console.log('2. Login as Student/TA/Professor/Vendor - should see registration button');
    console.log('3. The workshop should show "🔒 Restricted" badge');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

updateWorkshopRestriction();
