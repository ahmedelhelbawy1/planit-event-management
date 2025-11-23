import mongoose from 'mongoose';
import PlatformBoothApplication from './src/models/PlatformBoothApplication.js';
import User from './src/models/User.js';

const MONGO_URI = 'mongodb://localhost:27017/planit';

const verifyApplications = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Get all pending booth applications
    const applications = await PlatformBoothApplication.find({ status: 'pending' })
      .populate('vendor', 'companyName email')
      .sort({ createdAt: -1 });

    console.log(`\nFound ${applications.length} pending applications:\n`);

    applications.forEach((app, index) => {
      console.log(`${index + 1}. ${app.vendor.companyName}`);
      console.log(`   Email: ${app.vendor.email}`);
      console.log(`   Booth: ${app.boothLocation} (${app.boothSize})`);
      console.log(`   Period: ${app.startDate?.toLocaleDateString()} - ${app.endDate?.toLocaleDateString()}`);
      console.log(`   Attendees: ${app.attendees.length}`);
      console.log(`   Status: ${app.status}`);
      console.log('');
    });

    // Check for conflicts
    const conflicts = [];
    for (let i = 0; i < applications.length; i++) {
      for (let j = i + 1; j < applications.length; j++) {
        const app1 = applications[i];
        const app2 = applications[j];
        
        if (app1.vendor._id.toString() !== app2.vendor._id.toString()) {
          const app1Start = new Date(app1.startDate);
          const app1End = new Date(app1.endDate);
          const app2Start = new Date(app2.startDate);
          const app2End = new Date(app2.endDate);
          
          const datesOverlap = (
            app1Start <= app2End && app2Start <= app1End
          );
          
          if (datesOverlap && app1.boothLocation === app2.boothLocation) {
            conflicts.push({
              vendor1: app1.vendor.companyName,
              vendor2: app2.vendor.companyName,
              booth: app1.boothLocation,
              period: `${app1Start.toLocaleDateString()} - ${app1End.toLocaleDateString()}`
            });
          }
        }
      }
    }

    console.log(`\n🔍 Found ${conflicts.length} conflicts:\n`);
    conflicts.forEach((conflict, index) => {
      console.log(`${index + 1}. ${conflict.vendor1} vs ${conflict.vendor2}`);
      console.log(`   Booth: ${conflict.booth}`);
      console.log(`   Period: ${conflict.period}`);
      console.log('');
    });

  } catch (error) {
    console.error('Error verifying applications:', error);
  } finally {
    await mongoose.disconnect();
  }
};

verifyApplications();
