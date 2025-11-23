import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import User from './src/models/User.js';

const MONGO_URI = 'mongodb://localhost:27017/planit';

async function recreateWorkshop() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Find the professor you're logged in as
    const professor = await User.findOne({ userType: 'Professor' });
    if (!professor) {
      console.error('No professor found in database.');
      return;
    }
    console.log(`Using professor: ${professor.username} (${professor.email})`);

    // Delete the old test workshop
    const oldWorkshop = await Workshop.findOne({ name: 'Test Workshop for Certificates' });
    if (oldWorkshop) {
      await Workshop.findByIdAndDelete(oldWorkshop._id);
      console.log('Deleted old test workshop');
    }

    // Create a past workshop (so it appears in certificates)
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 7); // 7 days ago
    const earlierDate = new Date(pastDate);
    earlierDate.setHours(earlierDate.getHours() - 2); // 2 hours before end

    const workshop = new Workshop({
      name: 'Test Workshop for Certificates',
      shortDescription: 'Test workshop for certificate functionality',
      description: 'This is a test workshop to demonstrate certificate functionality with proper required fields',
      fullAgenda: '1. Introduction\n2. Main content\n3. Q&A\n4. Closing remarks',
      location: 'GUC Cairo',
      facultyResponsible: 'MET',
      startDateTime: earlierDate,
      endDateTime: pastDate,
      registrationDeadline: new Date(pastDate.getTime() - 24 * 60 * 60 * 1000), // 1 day before start
      capacity: 30,
      requiredBudget: 1000,
      fundingSource: 'GUC',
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
    console.log('Test workshop recreated successfully!');
    console.log(`Workshop ID: ${workshop._id}`);
    console.log(`Workshop name: ${workshop.name}`);
    console.log(`Registrations: ${workshop.registrations.length}`);
    console.log('End DateTime (past):', workshop.endDateTime);
    console.log('Created by:', professor.username);

  } catch (error) {
    console.error('Error recreating test workshop:', error);
  } finally {
    await mongoose.disconnect();
  }
}

recreateWorkshop();
