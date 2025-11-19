import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import User from './src/models/User.js';

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/planit')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    createProfessorRestrictedWorkshop();
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

async function createProfessorRestrictedWorkshop() {
  try {
    // Find a professor user to be the organizer
    const professor = await User.findOne({ userType: 'Professor' });
    if (!professor) {
      console.log('❌ No professor found. Creating a professor first...');
      
      // Create a professor user
      const newProfessor = new User({
        username: 'professor',
        email: 'professor@guc.edu.eg',
        password: 'professor',
        firstName: 'Professor',
        lastName: 'User',
        userType: 'Professor',
        gucId: '20000001',
        isActive: true,
        isApprovedByAdmin: true,
        isVerified: true,
        profile: {
          department: 'Computer Science',
          title: 'Assistant Professor'
        }
      });
      
      await newProfessor.save();
      console.log('✅ Professor user created');
    }

    // Find professor for organizer
    const organizer = await User.findOne({ userType: 'Professor' });
    
    // Delete existing workshop with same title
    await Workshop.deleteMany({ title: 'Student & Staff Exclusive Workshop' });
    console.log('🗑️  Cleared existing workshop');

    // Create workshop that restricts professors
    const workshop = new Workshop({
      name: 'Student & Staff Exclusive Workshop',
      shortDescription: 'Interactive workshop exclusively for students and staff - professors cannot register',
      fullAgenda: '1. Introduction to Practical Skills Development\n2. Hands-on Learning Activities\n3. Group Projects and Collaboration\n4. Q&A Session with Industry Experts\n5. Certificate Distribution',
      location: 'GUC Cairo',
      startDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      endDateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + (3 * 60 * 60 * 1000)), // 7 days from now + 3 hours
      facultyResponsible: 'MET',
      professorsParticipating: [organizer._id],
      requiredBudget: 500,
      fundingSource: 'GUC',
      extraRequiredResources: 'Laptops, projector, whiteboard, markers',
      capacity: 30,
      registrationDeadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      accessControl: {
        isRestricted: true,
        allowedUserTypes: ['Student', 'Staff', 'TeacherAssistant']
      },
      createdBy: organizer._id,
      status: 'published',
      eventsOfficeFeedback: 'Workshop approved for student and staff participation only'
    });

    await workshop.save();
    
    console.log('✅ Professor-restricted workshop created successfully!');
    console.log('\n📋 Workshop Details:');
    console.log('========================');
    console.log('📝 Name:', workshop.name);
    console.log('📄 Short Description:', workshop.shortDescription);
    console.log('🎯 Type: Workshop');
    console.log('👥 Created By:', `${organizer.firstName} ${organizer.lastName}`);
    console.log('📅 Date:', workshop.startDateTime.toLocaleDateString());
    console.log('⏰ Time:', `${workshop.startDateTime.toLocaleTimeString()} - ${workshop.endDateTime.toLocaleTimeString()}`);
    console.log('📍 Location:', workshop.location);
    console.log('👤 Capacity:', workshop.capacity);
    console.log('🚫 Access Control:', workshop.accessControl.isRestricted ? 'Restricted' : 'Open');
    console.log('✅ Allowed User Types:', workshop.accessControl.allowedUserTypes.join(', '));
    console.log('❌ Restricted User Types: Professor (not in allowed list)');
    console.log('========================');
    console.log('\n📋 Registration Rules:');
    console.log('✅ Students CAN register');
    console.log('✅ Staff CAN register');
    console.log('✅ Teacher Assistants CAN register');
    console.log('✅ Admins CAN register');
    console.log('❌ Professors CANNOT register');
    console.log('========================');
    console.log('\n💡 Workshop is now available for registration by all user types except professors!');
    
  } catch (error) {
    console.error('❌ Error creating workshop:', error);
  } finally {
    mongoose.connection.close();
  }
}
