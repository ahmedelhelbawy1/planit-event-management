import mongoose from 'mongoose';
import Workshop from './src/models/Workshop.js';
import User from './src/models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const createTestData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Find a professor user
    const professor = await User.findOne({ userType: 'Professor' });
    if (!professor) {
      console.log('No professor found. Creating one...');
      const newProfessor = new User({
        username: 'testprofessor',
        email: 'professor@test.com',
        password: 'password123',
        userType: 'Professor',
        firstName: 'Test',
        lastName: 'Professor'
      });
      await newProfessor.save();
      console.log('Created test professor');
    }

    // Create completed workshops with registrations
    const completedWorkshops = [
      {
        name: 'Introduction to React Development',
        description: 'A comprehensive workshop on React fundamentals covering components, state management, and hooks',
        shortDescription: 'Learn React basics',
        fullAgenda: '9:00-9:30: Introduction to React\n9:30-10:30: Components and Props\n10:30-10:45: Break\n10:45-11:00: State Management and Hooks',
        location: 'GUC Cairo',
        facultyResponsible: 'MET',
        professorsParticipating: [professor?._id],
        createdBy: professor?._id,
        startDateTime: new Date('2025-01-15T09:00:00'),
        endDateTime: new Date('2025-01-15T11:00:00'), // Past date
        registrationDeadline: new Date('2025-01-14T23:59:59'),
        capacity: 30,
        requiredBudget: 500,
        fundingSource: 'GUC',
        status: 'published',
        registrations: [
          {
            name: 'John Student',
            email: 'john@student.com',
            studentStaffId: 'STU001',
            registeredAt: new Date('2025-01-10T10:00:00'),
            certificateSent: false
          },
          {
            name: 'Jane Student',
            email: 'jane@student.com',
            studentStaffId: 'STU002',
            registeredAt: new Date('2025-01-11T14:30:00'),
            certificateSent: false
          },
          {
            name: 'Bob Staff',
            email: 'bob@staff.com',
            studentStaffId: 'STA001',
            registeredAt: new Date('2025-01-12T09:15:00'),
            certificateSent: true // One already has certificate
          }
        ]
      },
      {
        name: 'Advanced JavaScript Techniques',
        description: 'Deep dive into advanced JavaScript concepts including closures, prototypes, and async programming',
        shortDescription: 'Advanced JS workshop',
        fullAgenda: '14:00-14:45: Closures and Scope\n14:45-15:30: Prototypes and Inheritance\n15:30-15:45: Break\n15:45-16:00: Async Programming and Promises',
        location: 'GUC Berlin',
        facultyResponsible: 'MET',
        professorsParticipating: [professor?._id],
        createdBy: professor?._id,
        startDateTime: new Date('2025-01-20T14:00:00'),
        endDateTime: new Date('2025-01-20T16:00:00'), // Past date
        registrationDeadline: new Date('2025-01-19T23:59:59'),
        capacity: 25,
        requiredBudget: 300,
        fundingSource: 'external',
        status: 'published',
        registrations: [
          {
            name: 'Alice Student',
            email: 'alice@student.com',
            studentStaffId: 'STU003',
            registeredAt: new Date('2025-01-15T11:00:00'),
            certificateSent: false
          }
        ]
      },
      {
        name: 'Database Design Workshop',
        description: 'Learn database design principles, normalization, and SQL fundamentals',
        shortDescription: 'Database design basics',
        fullAgenda: '10:00-10:30: Database Design Principles\n10:30-11:00: Normalization and Relationships\n11:00-11:30: SQL Fundamentals and Queries',
        location: 'GUC Cairo',
        facultyResponsible: 'MET',
        professorsParticipating: [professor?._id],
        createdBy: professor?._id,
        startDateTime: new Date('2025-01-25T10:00:00'),
        endDateTime: new Date('2025-01-25T12:00:00'), // Past date
        registrationDeadline: new Date('2025-01-24T23:59:59'),
        capacity: 20,
        requiredBudget: 400,
        fundingSource: 'GUC',
        status: 'published',
        registrations: [] // No registrations
      }
    ];

    // Insert the workshops
    for (const workshopData of completedWorkshops) {
      const existing = await Workshop.findOne({ name: workshopData.name });
      if (!existing) {
        const workshop = new Workshop(workshopData);
        await workshop.save();
        console.log(`Created workshop: ${workshop.name}`);
      } else {
        console.log(`Workshop already exists: ${existing.name}`);
      }
    }

    console.log('Test data creation completed!');
    process.exit(0);
  } catch (error) {
    console.error('Error creating test data:', error);
    process.exit(1);
  }
};

createTestData();
