import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Test script to verify API functionality
async function testAPIAccessControl() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/planit');

    console.log('Connected to MongoDB');

    // Find the test workshop
    const workshop = await Workshop.findOne({ name: 'Test Workshop for Access Control' });
    if (!workshop) {
      console.log('Test workshop not found. Please run testAccessControl.js first.');
      return;
    }

    console.log('Found test workshop:', workshop.name);
    console.log('Current access control:', workshop.accessControl);

    // Test updating access control
    console.log('\nTesting access control update...');
    
    // Update to restrict to only Students and Staff
    workshop.accessControl.isRestricted = true;
    workshop.accessControl.allowedUserTypes = ['Student', 'Staff'];
    await workshop.save();
    
    console.log('Updated access control to restrict to Student and Staff');
    console.log('Student can register:', workshop.canUserRegister('Student'));
    console.log('Staff can register:', workshop.canUserRegister('Staff'));
    console.log('Professor can register:', workshop.canUserRegister('Professor'));
    console.log('Vendor can register:', workshop.canUserRegister('Vendor'));

    // Test updating to allow all users
    workshop.accessControl.isRestricted = false;
    workshop.accessControl.allowedUserTypes = [];
    await workshop.save();
    
    console.log('\nUpdated access control to allow all users');
    console.log('Student can register:', workshop.canUserRegister('Student'));
    console.log('Staff can register:', workshop.canUserRegister('Staff'));
    console.log('Professor can register:', workshop.canUserRegister('Professor'));
    console.log('Vendor can register:', workshop.canUserRegister('Vendor'));

    console.log('\nAPI access control tests completed successfully!');
    console.log('\nYou can now test the frontend by:');
    console.log('1. Logging in as an Events Office user');
    console.log('2. Navigating to the Access Control tab');
    console.log('3. Selecting a workshop and updating its access control settings');

  } catch (error) {
    console.error('Error testing API access control:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

testAPIAccessControl();
