import mongoose from 'mongoose';
import User from './src/models/User.js';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const createRestrictedWorkshop = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find a professor to associate with the workshop
    const professor = await User.findOne({ userType: 'Professor' });
    
    if (!professor) {
      console.log('No professor found. Creating a test professor first...');
      const testProfessor = new User({
        username: 'testprofessor',
        email: 'professor@guc.edu.eg',
        password: 'password123',
        userType: 'Professor',
        firstName: 'Test',
        lastName: 'Professor',
        gucId: 'PROF001'
      });
      await testProfessor.save();
      console.log('Created test professor');
    }

    // Create a new workshop restricted to Staff only
    const restrictedWorkshop = new Workshop({
      name: 'Advanced Research Methods - Staff Only',
      shortDescription: 'An exclusive workshop on advanced research methodologies designed specifically for staff members.',
      fullAgenda: '9:00-10:30: Introduction to Advanced Research Methods\n10:30-10:45: Coffee Break\n10:45-12:00: Data Analysis Techniques\n12:00-13:00: Lunch Break\n13:00-14:30: Academic Writing Skills\n14:30-14:45: Coffee Break\n14:45-16:00: Research Ethics and Integrity\n16:00-17:00: Q&A and Discussion',
      location: 'GUC Cairo',
      facultyResponsible: 'MET',
      startDateTime: new Date('2025-02-15T09:00:00'),
      endDateTime: new Date('2025-02-15T17:00:00'),
      registrationDeadline: new Date('2025-02-10T23:59:59'),
      capacity: 30,
      status: 'published',
      professorsParticipating: [professor ? professor._id : null],
      requiredBudget: 5000,
      fundingSource: 'GUC',
      createdBy: professor ? professor._id : null,
      accessControl: {
        isRestricted: true,
        allowedUserTypes: ['Staff']  // Only Staff can register
      },
      registrations: []
    });

    await restrictedWorkshop.save();
    console.log('\n✅ Successfully created restricted workshop:');
    console.log(`📝 Name: ${restrictedWorkshop.name}`);
    console.log(`📍 Location: ${restrictedWorkshop.location}`);
    console.log(`📅 Start: ${restrictedWorkshop.startDateTime.toLocaleString()}`);
    console.log(`🔒 Restricted to: ${restrictedWorkshop.accessControl.allowedUserTypes.join(', ')}`);
    console.log(`👥 Capacity: ${restrictedWorkshop.capacity}`);
    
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

createRestrictedWorkshop();
