import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Workshop from './src/models/Workshop.js';
import User from './src/models/User.js';

dotenv.config();

const WORKSHOP_NAME = 'Certificate Test Workshop';
const TEST_STUDENT_EMAIL = 'ahmed.elheblawy@student.guc.edu.eg';

const ensureProfessor = async () => {
  let professor = await User.findOne({ userType: 'Professor' });
  if (professor) return professor;

  professor = new User({
    username: 'testprofessor',
    email: 'professor@test.com',
    password: 'password123',
    userType: 'Professor',
    firstName: 'Test',
    lastName: 'Professor'
  });
  await professor.save();
  console.log('Created fallback professor (testprofessor/password123)');
  return professor;
};

const ensureStudent = async () => {
  let student = await User.findOne({ email: TEST_STUDENT_EMAIL });
  if (student) return student;

  student = new User({
    username: 'ahmed.elheblawy',
    email: TEST_STUDENT_EMAIL,
    password: 'student123',
    userType: 'Student',
    firstName: 'Ahmed',
    lastName: 'Elheblawy',
    gucId: 'STU001'
  });
  await student.save();
  console.log('Created test student (ahmed.elheblawy / student123)');
  return student;
};

const createOrUpdateWorkshop = async ({ professor, student }) => {
  const existing = await Workshop.findOne({ name: WORKSHOP_NAME });

  const baseWorkshopData = {
    name: WORKSHOP_NAME,
    shortDescription: 'Test workshop used to send certificate emails',
    description: 'Certificate flow test workshop', // legacy field support
    fullAgenda: '10:00-10:30 Welcome\n10:30-11:00 Hands-on session',
    location: 'GUC Cairo',
    facultyResponsible: 'MET',
    professorsParticipating: [professor._id],
    createdBy: professor._id,
    startDateTime: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
    endDateTime: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago (already finished)
    registrationDeadline: new Date(Date.now() - 1000 * 60 * 60 * 24),
    capacity: 30,
    requiredBudget: 0,
    fundingSource: 'GUC',
    status: 'published'
  };

  const registration = {
    name: `${student.firstName} ${student.lastName}`.trim() || 'Ahmed Elheblawy',
    email: TEST_STUDENT_EMAIL,
    studentStaffId: student.gucId || 'STU001',
    userId: student._id,
    registeredAt: new Date(baseWorkshopData.startDateTime.getTime() - 1000 * 60 * 60 * 24),
    certificateSent: false,
    certificateSentAt: null,
    certificateFilePath: null
  };

  if (existing) {
    const already = existing.registrations.find(reg => reg.email === TEST_STUDENT_EMAIL);
    if (!already) {
      existing.registrations.push(registration);
      await existing.save();
      console.log('Added Ahmed registration to existing Certificate Test Workshop');
    } else {
      already.name = registration.name;
      already.studentStaffId = registration.studentStaffId;
      already.userId = registration.userId;
      already.certificateSent = false;
      already.certificateSentAt = null;
      already.certificateFilePath = null;
      await existing.save();
      console.log('Reset existing registration for Ahmed on Certificate Test Workshop');
    }
    return existing;
  }

  const workshop = new Workshop({
    ...baseWorkshopData,
    registrations: [registration]
  });

  await workshop.save();
  console.log('Created Certificate Test Workshop with Ahmed registered');
  return workshop;
};

const run = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI (or MONGODB_URI) is not set in the environment');
    }

    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    const professor = await ensureProfessor();
    const student = await ensureStudent();
    const workshop = await createOrUpdateWorkshop({ professor, student });

    console.log('\nSetup complete!');
    console.log(`Workshop ID: ${workshop._id}`);
    console.log(`Registered participant: ${TEST_STUDENT_EMAIL}`);
    console.log('You can now log in as the professor and send the certificate.');
  } catch (error) {
    console.error('Error creating certificate test workshop:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

run();
