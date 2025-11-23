import mongoose from 'mongoose';
import User from './src/models/User.js';
import Workshop from './src/models/Workshop.js';
import dotenv from 'dotenv';

dotenv.config();

const setupTestStudent = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find or create student user with your email
    let student = await User.findOne({ email: 'ahmed.elheblawy@student.guc.edu.eg' });
    
    if (!student) {
      student = new User({
        username: 'ahmed.elheblawy',
        email: 'ahmed.elheblawy@student.guc.edu.eg',
        password: 'student123',
        userType: 'Student',
        firstName: 'Ahmed',
        lastName: 'Elheblawy',
        gucId: '12345678'
      });
      await student.save();
      console.log('Created test student: ahmed.elheblawy@student.guc.edu.eg');
    } else {
      console.log('Found existing student: ahmed.elheblawy@student.guc.edu.eg');
    }

    // Update workshop registrations to use your email
    const workshops = await Workshop.find({});
    
    for (const workshop of workshops) {
      if (workshop.registrations && workshop.registrations.length > 0) {
        // Update first registration to use your email
        workshop.registrations[0].name = 'Ahmed Elheblawy';
        workshop.registrations[0].email = 'ahmed.elheblawy@student.guc.edu.eg';
        workshop.registrations[0].studentStaffId = 'STU001';
        workshop.registrations[0].certificateSent = false;
        
        await workshop.save();
        console.log(`Updated registration for workshop: ${workshop.name}`);
      }
    }

    console.log('\nSetup complete! You can now:');
    console.log('1. Login as student: ahmed.elheblawy / student123');
    console.log('2. Login as professor: testprofessor / password123');
    console.log('3. Send certificate to your email: ahmed.elheblawy@student.guc.edu.eg');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

setupTestStudent();
