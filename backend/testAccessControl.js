import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Test script to verify access control functionality
async function testAccessControl() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/planit', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Find a workshop to test with
    const workshop = await Workshop.findOne();
    if (!workshop) {
      console.log('No workshops found. Creating a test workshop...');
      
      // Create a test workshop
      const testWorkshop = new Workshop({
        name: 'Test Workshop for Access Control',
        description: 'This is a test workshop',
        shortDescription: 'Test workshop for access control',
        startDateTime: new Date(Date.now() + 86400000), // Tomorrow
        endDateTime: new Date(Date.now() + 172800000), // Day after tomorrow
        registrationDeadline: new Date(Date.now() + 43200000), // 12 hours from now
        location: 'GUC Cairo',
        capacity: 30,
        fundingSource: 'GUC',
        facultyResponsible: 'MET',
        requiredBudget: 1000,
        createdBy: new mongoose.Types.ObjectId(), // This should be a valid user ID
        fullAgenda: 'Test agenda for access control testing',
        professorsParticipating: [],
        status: 'published'
      });

      await testWorkshop.save();
      console.log('Test workshop created');
      
      // Test access control on the new workshop
      console.log('Testing access control...');
      
      // Test 1: Default behavior (no restrictions)
      console.log('Test 1 - Can user register when access is not restricted:');
      console.log('Student can register:', testWorkshop.canUserRegister('Student'));
      console.log('Professor can register:', testWorkshop.canUserRegister('Professor'));
      
      // Test 2: With restrictions
      testWorkshop.accessControl.isRestricted = true;
      testWorkshop.accessControl.allowedUserTypes = ['Student', 'Professor'];
      
      console.log('\nTest 2 - Can user register when access is restricted to Student and Professor:');
      console.log('Student can register:', testWorkshop.canUserRegister('Student'));
      console.log('Professor can register:', testWorkshop.canUserRegister('Professor'));
      console.log('Staff can register:', testWorkshop.canUserRegister('Staff'));
      console.log('Vendor can register:', testWorkshop.canUserRegister('Vendor'));
      
      // Test 3: Empty allowed list (no one can register)
      testWorkshop.accessControl.allowedUserTypes = [];
      
      console.log('\nTest 3 - Can user register when access is restricted but no types are allowed:');
      console.log('Student can register:', testWorkshop.canUserRegister('Student'));
      console.log('Professor can register:', testWorkshop.canUserRegister('Professor'));
      
      console.log('\nAccess control tests completed successfully!');
      
    } else {
      console.log('Found existing workshop:', workshop.name);
      
      // Test access control on existing workshop
      console.log('Testing access control on existing workshop...');
      
      // Test default behavior
      console.log('Student can register (default):', workshop.canUserRegister('Student'));
      console.log('Professor can register (default):', workshop.canUserRegister('Professor'));
      
      // Update access control
      workshop.accessControl.isRestricted = true;
      workshop.accessControl.allowedUserTypes = ['Student'];
      await workshop.save();
      
      console.log('After setting restriction to Students only:');
      console.log('Student can register:', workshop.canUserRegister('Student'));
      console.log('Professor can register:', workshop.canUserRegister('Professor'));
    }

  } catch (error) {
    console.error('Error testing access control:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

testAccessControl();
