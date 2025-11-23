import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import User from './src/models/User.js';

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/planit')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    testAPI();
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

async function testAPI() {
  try {
    // Find a professor user
    const professor = await User.findOne({ userType: 'Professor' });
    if (!professor) {
      console.log('❌ No professor found');
      mongoose.connection.close();
      return;
    }

    // Find a workshop created by this professor
    const workshop = await Workshop.findOne({ createdBy: professor._id });
    if (!workshop) {
      console.log('❌ No workshop found for professor');
      mongoose.connection.close();
      return;
    }

    console.log('📋 Workshop found:');
    console.log('   ID:', workshop._id);
    console.log('   Name:', workshop.name);
    console.log('   Created by:', workshop.createdBy);
    console.log('   Registrations count:', workshop.registrations?.length || 0);
    console.log('   Registration details:', workshop.registrations);

    // Test the populated query that the API uses
    const populatedWorkshop = await Workshop.findById(workshop._id)
      .populate('registrations.userId', 'username firstName lastName email userType profile');
    
    console.log('\n📋 Populated workshop:');
    console.log('   Registrations after populate:', populatedWorkshop.registrations);

    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error);
    mongoose.connection.close();
  }
}
