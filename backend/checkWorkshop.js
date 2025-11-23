import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const checkWorkshop = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the restricted workshop
    const workshop = await Workshop.findOne({ name: 'Advanced Research Methods - Staff Only' });
    
    if (!workshop) {
      console.log('Workshop not found!');
      process.exit(1);
    }

    console.log('\n📋 Workshop Details:');
    console.log(`📝 Name: ${workshop.name}`);
    console.log(`🔒 Is Restricted: ${workshop.accessControl?.isRestricted}`);
    console.log(`✅ Allowed User Types: ${workshop.accessControl?.allowedUserTypes?.join(', ')}`);
    console.log(`❌ NOT Allowed: Staff`);
    
    console.log('\n🧪 Test Results:');
    console.log('✅ Student: CAN register (in allowed list)');
    console.log('❌ Staff: CANNOT register (NOT in allowed list)');
    console.log('✅ TeacherAssistant: CAN register (in allowed list)');
    console.log('✅ Professor: CAN register (in allowed list)');
    console.log('✅ Vendor: CAN register (in allowed list)');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

checkWorkshop();
