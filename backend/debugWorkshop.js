import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const debugWorkshop = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the workshop
    const workshop = await Workshop.findOne({ name: 'Advanced Research Methods - Staff Only' });
    
    if (!workshop) {
      console.log('Workshop not found!');
      process.exit(1);
    }

    console.log('\n📋 Workshop Details:');
    console.log(`📝 Name: ${workshop.name}`);
    console.log(`🔒 Is Restricted: ${workshop.accessControl?.isRestricted}`);
    console.log(`✅ Allowed User Types:`, workshop.accessControl?.allowedUserTypes);
    console.log(`📅 Start: ${workshop.startDateTime.toLocaleString()}`);
    console.log(`📅 Registration Deadline: ${workshop.registrationDeadline.toLocaleString()}`);
    
    // Check if registration should be open
    const now = new Date();
    const deadline = new Date(workshop.registrationDeadline);
    const isRegistrationOpen = now < deadline;
    
    console.log(`\n📅 Registration Status:`);
    console.log(`Current Time: ${now.toLocaleString()}`);
    console.log(`Deadline: ${deadline.toLocaleString()}`);
    console.log(`Registration Open: ${isRegistrationOpen}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

debugWorkshop();
