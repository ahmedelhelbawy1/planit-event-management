const mongoose = require('mongoose');
const Workshop = require('./src/models/Workshop');
const User = require('./src/models/User');

const MONGO_URI = 'mongodb://localhost:27017/planit';

async function createTestWorkshop() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Find or create the professor user (you can adjust this)
    let professor = await User.findOne({ userType: 'Professor' });
    if (!professor) {
      professor = new User({
        username: 'testprof',
        email: 'prof@test.com',
        password: 'password123',
        userType: 'Professor',
        firstName: 'Test',
        lastName: 'Professor'
      });
      await professor.save();
      console.log('Created test professor');
    }

    // Create a past workshop (so it appears in certificates)
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 7); // 7 days ago
    const earlierDate = new Date(pastDate);
    earlierDate.setHours(earlierDate.getHours() - 2); // 2 hours before end

    const workshop = new Workshop({
      name: 'Test Workshop for Certificates',
      description: 'This is a test workshop to demonstrate certificate functionality',
      location: 'Room 101, Main Building',
      facultyResponsible: 'Engineering',
      startDateTime: earlierDate,
      endDateTime: pastDate,
      registrationDeadline: new Date(pastDate.getTime() - 24 * 60 * 60 * 1000), // 1 day before start
      capacity: 30,
      createdBy: professor._id,
      status: 'published',
      professorsParticipating: [professor._id],
      registrations: [
        {
          name: 'Ahmed Elhelawy',
          email: 'ahmed.elhelawy@student.guc.edu.eg',
          studentStaffId: '900200001',
          registeredAt: new Date(pastDate.getTime() - 48 * 60 * 60 * 1000), // 2 days before workshop
          certificateSent: false
        },
        {
          name: 'Ahmed Amr Moayed',
          email: 'ahmedamrmoayed21@gmail.com',
          studentStaffId: '900200002',
          registeredAt: new Date(pastDate.getTime() - 48 * 60 * 60 * 1000), // 2 days before workshop
          certificateSent: false
        }
      ]
    });

    await workshop.save();
    console.log('Test workshop created successfully!');
    console.log(`Workshop ID: ${workshop._id}`);
    console.log(`Workshop name: ${workshop.name}`);
    console.log(`Registrations: ${workshop.registrations.length}`);
    console.log('End DateTime (past):', workshop.endDateTime);

  } catch (error) {
    console.error('Error creating test workshop:', error);
  } finally {
    await mongoose.disconnect();
  }
}

createTestWorkshop();
