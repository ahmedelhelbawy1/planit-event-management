import mongoose from 'mongoose';
import User from './src/models/User.js';
import bcrypt from 'bcryptjs';

const MONGO_URI = 'mongodb://localhost:27017/planit';

async function createTestProfessor() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Delete existing professor if exists
    await User.deleteOne({ username: 'testprof' });

    // Create a test professor with known password
    const hashedPassword = await bcrypt.hash('password123', 12);
    const professor = new User({
      username: 'testprof',
      email: 'testprof@guc.edu.eg',
      password: hashedPassword,
      userType: 'Professor',
      firstName: 'Test',
      lastName: 'Professor'
    });

    await professor.save();
    console.log('Test professor created successfully!');
    console.log('Username: testprof');
    console.log('Password: password123');
    console.log('Email: testprof@guc.edu.eg');

  } catch (error) {
    console.error('Error creating test professor:', error);
  } finally {
    await mongoose.disconnect();
  }
}

createTestProfessor();
