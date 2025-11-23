import mongoose from 'mongoose';
import PlatformBoothApplication from './src/models/PlatformBoothApplication.js';
import './src/models/User.js'; // Import User model to register the schema

const MONGO_URI = '***REDACTED***';

const testAPI = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    // Test the exact same query as the API
    const applications = await PlatformBoothApplication.find({})
      .populate('vendor', 'username firstName lastName email companyName')
      .populate('reviewedBy', 'username firstName lastName')
      .sort({ createdAt: -1 });

    console.log(`\n📊 Total applications found: ${applications.length}\n`);

    applications.forEach((app, index) => {
      console.log(`${index + 1}. ${app.vendor?.companyName || 'Unknown Vendor'}`);
      console.log(`   ID: ${app._id}`);
      console.log(`   Status: ${app.status}`);
      console.log(`   Booth: ${app.boothLocation}`);
      console.log(`   Period: ${app.startDate?.toLocaleDateString()} - ${app.endDate?.toLocaleDateString()}`);
      console.log(`   Vendor Email: ${app.vendor?.email}`);
      console.log('');
    });

  } catch (error) {
    console.error('Error testing API:', error);
  } finally {
    await mongoose.disconnect();
  }
};

testAPI();
