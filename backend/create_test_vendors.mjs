import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './src/models/User.js';
import PlatformBoothApplication from './src/models/PlatformBoothApplication.js';

const MONGO_URI = '***REDACTED***';

const createTestVendors = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Create two test vendors
    const vendor1Data = {
      username: 'vendor1',
      firstName: 'John',
      lastName: 'Smith',
      email: 'vendor1@techcorp.com',
      password: 'vendor123',
      userType: 'Vendor',
      companyName: 'TechCorp Solutions',
      industry: 'Technology',
      website: 'https://techcorp.com',
      description: 'Leading technology solutions provider'
    };

    const vendor2Data = {
      username: 'vendor2',
      firstName: 'Sarah',
      lastName: 'Johnson',
      email: 'vendor2@innovateco.com',
      password: 'vendor123',
      userType: 'Vendor',
      companyName: 'InnovateCo Industries',
      industry: 'Manufacturing',
      website: 'https://innovateco.com',
      description: 'Innovative manufacturing solutions'
    };

    // Check if vendors already exist
    const existingVendor1 = await User.findOne({ email: vendor1Data.email });
    const existingVendor2 = await User.findOne({ email: vendor2Data.email });

    let vendor1, vendor2;

    if (!existingVendor1) {
      const hashedPassword = await bcrypt.hash(vendor1Data.password, 12);
      vendor1 = new User({
        ...vendor1Data,
        password: hashedPassword
      });
      await vendor1.save();
      console.log('Created vendor 1:', vendor1.companyName);
    } else {
      vendor1 = existingVendor1;
      console.log('Vendor 1 already exists:', vendor1.companyName);
    }

    if (!existingVendor2) {
      const hashedPassword = await bcrypt.hash(vendor2Data.password, 12);
      vendor2 = new User({
        ...vendor2Data,
        password: hashedPassword
      });
      await vendor2.save();
      console.log('Created vendor 2:', vendor2.companyName);
    } else {
      vendor2 = existingVendor2;
      console.log('Vendor 2 already exists:', vendor2.companyName);
    }

    // Create overlapping booth applications
    const commonStartDate = new Date();
    const commonEndDate = new Date();
    commonStartDate.setDate(commonStartDate.getDate() + 7); // Start 7 days from now
    commonEndDate.setDate(commonEndDate.getDate() + 14); // End 14 days from now

    // Application 1 - Vendor 1 for North-1 booth
    const app1 = new PlatformBoothApplication({
      vendor: vendor1._id,
      attendees: [
        { name: 'Alice Smith', email: 'alice@techcorp.com' },
        { name: 'Bob Wilson', email: 'bob@techcorp.com' }
      ],
      duration: 1, // 1 week
      boothLocation: 'north-1',
      boothSize: '4x4',
      startDate: commonStartDate,
      endDate: commonEndDate,
      status: 'pending'
    });

    // Application 2 - Vendor 2 for same North-1 booth (conflict!)
    const app2 = new PlatformBoothApplication({
      vendor: vendor2._id,
      attendees: [
        { name: 'Carol Davis', email: 'carol@innovateco.com' },
        { name: 'David Brown', email: 'david@innovateco.com' }
      ],
      duration: 1, // 1 week
      boothLocation: 'north-1', // Same booth location!
      boothSize: '4x4', // Same booth size!
      startDate: commonStartDate, // Same start date!
      endDate: commonEndDate, // Same end date!
      status: 'pending'
    });

    // Check if applications already exist
    const existingApp1 = await PlatformBoothApplication.findOne({ 
      vendor: vendor1._id, 
      boothLocation: 'north-1',
      startDate: commonStartDate 
    });
    const existingApp2 = await PlatformBoothApplication.findOne({ 
      vendor: vendor2._id, 
      boothLocation: 'north-1',
      startDate: commonStartDate 
    });

    if (!existingApp1) {
      await app1.save();
      console.log('Created conflicting application 1 for:', vendor1.companyName);
    } else {
      console.log('Application 1 already exists for:', vendor1.companyName);
    }

    if (!existingApp2) {
      await app2.save();
      console.log('Created conflicting application 2 for:', vendor2.companyName);
    } else {
      console.log('Application 2 already exists for:', vendor2.companyName);
    }

    console.log('\n✅ Test setup complete!');
    console.log('📋 Conflicting booth applications created:');
    console.log(`   - ${vendor1.companyName} vs ${vendor2.companyName}`);
    console.log(`   - Booth: North-1`);
    console.log(`   - Period: ${commonStartDate.toLocaleDateString()} - ${commonEndDate.toLocaleDateString()}`);
    console.log('\n🔐 Login credentials:');
    console.log(`   Vendor 1: ${vendor1Data.email} / ${vendor1Data.password}`);
    console.log(`   Vendor 2: ${vendor2Data.email} / ${vendor2Data.password}`);

  } catch (error) {
    console.error('Error creating test data:', error);
  } finally {
    await mongoose.disconnect();
  }
};

createTestVendors();
