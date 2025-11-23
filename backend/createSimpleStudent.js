import mongoose from 'mongoose';
import User from './src/models/User.js';

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/planit')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    createSimpleStudent();
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

async function createSimpleStudent() {
  try {
    // Delete existing student users first
    await User.deleteMany({ userType: 'Student' });
    console.log('🗑️  Cleared existing student users');

    // Create new student user with simple credentials
    const studentUser = new User({
      username: 'student',
      email: 'student@guc.edu.eg',
      password: 'student', // This will be hashed by the pre-save hook
      firstName: 'Student',
      lastName: 'User',
      userType: 'Student',
      gucId: '30000001',
      isActive: true,
      profile: {
        department: 'Computer Science',
        level: '1',
        semester: '1'
      }
    });

    await studentUser.save();
    
    console.log('✅ Student user created successfully!');
    console.log('\n📋 Simple Student Credentials:');
    console.log('===============================');
    console.log('👤 Username: student');
    console.log('🔑 Password: student');
    console.log('📧 Email: student@guc.edu.eg');
    console.log('🎓 User Type: Student');
    console.log('🆔 GUC ID: 30000001');
    console.log('===============================');
    console.log('\n💡 Use these simple credentials to login as a student!');
    
  } catch (error) {
    console.error('❌ Error creating student user:', error);
  } finally {
    mongoose.connection.close();
  }
}
