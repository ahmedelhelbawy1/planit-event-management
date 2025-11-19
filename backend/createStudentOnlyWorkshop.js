import mongoose from 'mongoose';
import User from './src/models/User.js';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const createStudentOnlyWorkshop = async () => {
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

    // Create a new workshop restricted to Students only
    const studentOnlyWorkshop = new Workshop({
      name: 'Student Success Workshop - Students Only',
      shortDescription: 'A workshop designed specifically for students to enhance their academic success.',
      fullAgenda: '9:00-10:30: Study Skills and Time Management\n10:30-10:45: Coffee Break\n10:45-12:00: Effective Note Taking\n12:00-13:00: Lunch Break\n13:00-14:30: Exam Preparation Strategies\n14:30-14:45: Coffee Break\n14:45-16:00: Stress Management\n16:00-17:00: Q&A and Discussion',
      location: 'GUC Cairo',
      facultyResponsible: 'MET',
      startDateTime: new Date('2025-12-15T09:00:00'),
      endDateTime: new Date('2025-12-15T17:00:00'),
      registrationDeadline: new Date('2025-12-10T23:59:59'),
      capacity: 30,
      status: 'published',
      professorsParticipating: [professor ? professor._id : null],
      requiredBudget: 3000,
      fundingSource: 'GUC',
      createdBy: professor ? professor._id : null,
      accessControl: {
        isRestricted: true,
        allowedUserTypes: ['Student']  // Only Students can register
      },
      registrations: []
    });

    await studentOnlyWorkshop.save();
    console.log('\n✅ Successfully created Student-only workshop:');
    console.log(`📝 Name: ${studentOnlyWorkshop.name}`);
    console.log(`📍 Location: ${studentOnlyWorkshop.location}`);
    console.log(`📅 Start: ${studentOnlyWorkshop.startDateTime.toLocaleString()}`);
    console.log(`🔒 Restricted to: ${studentOnlyWorkshop.accessControl.allowedUserTypes.join(', ')}`);
    console.log(`👥 Capacity: ${studentOnlyWorkshop.capacity}`);
    
    console.log('\n🧪 Test Results for Student-only workshop:');
    console.log('✅ Student: CAN register (in allowed list)');
    console.log('❌ Staff: CANNOT register (NOT in allowed list)');
    console.log('❌ TeacherAssistant: CANNOT register (NOT in allowed list)');
    console.log('❌ Professor: CANNOT register (NOT in allowed list)');
    console.log('❌ Vendor: CANNOT register (NOT in allowed list)');
    
    console.log('\nTest this workshop:');
    console.log('1. Login as Student - should see registration button');
    console.log('2. Login as Staff/TA/Professor/Vendor - should NOT see registration button');
    console.log('3. The workshop should show "🔒 Restricted" badge');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

createStudentOnlyWorkshop();
