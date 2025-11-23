import mongoose from 'mongoose';
import User from './src/models/User.js';

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/planit', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB');
  createStudentUser();
})
.catch(err => {
  console.error('❌ MongoDB connection error:', err);
  process.exit(1);
});

async function createStudentUser() {
  try {
    // Check if student already exists
    const existingStudent = await User.findOne({ username: 'student.test' });
    if (existingStudent) {
      console.log('⚠️  Student user already exists:');
      console.log(`   Username: ${existingStudent.username}`);
      console.log(`   Email: ${existingStudent.email}`);
      console.log(`   GUC ID: ${existingStudent.gucId}`);
      console.log(`   User Type: ${existingStudent.userType}`);
      console.log(`   Password: student123`);
      mongoose.connection.close();
      return;
    }

    // Create new student user
    const studentUser = new User({
      username: 'student.test',
      email: 'student.test@guc.edu.eg',
      password: 'student123', // This will be hashed by the pre-save hook
      firstName: 'Test',
      lastName: 'Student',
      userType: 'Student',
      gucId: '30012345', // Required field for students
      isActive: true,
      profile: {
        department: 'Computer Science',
        level: '3',
        semester: '5'
      }
    });

    await studentUser.save();
    
    console.log('✅ Student user created successfully!');
    console.log('\n📋 Student Credentials:');
    console.log('========================');
    console.log(`👤 Username: student.test`);
    console.log(`🔑 Password: student123`);
    console.log(`📧 Email: student.test@guc.edu.eg`);
    console.log(`🎓 User Type: Student`);
    console.log(`📱 Department: Computer Science`);
    console.log(`📚 Level: 3`);
    console.log(`📖 Semester: 5`);
    console.log('========================');
    console.log('\n💡 You can now use these credentials to login as a student!');
    
  } catch (error) {
    console.error('❌ Error creating student user:', error);
  } finally {
    mongoose.connection.close();
  }
}
