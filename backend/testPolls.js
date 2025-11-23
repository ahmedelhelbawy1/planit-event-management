import mongoose from 'mongoose';
import { config } from 'dotenv';

config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const VendorPoll = await import('./src/models/VendorPoll.js');
    
    try {
      // Check total polls
      const totalPolls = await VendorPoll.default.find({});
      console.log('Total polls:', totalPolls.length);
      
      // Check active polls
      const activePolls = await VendorPoll.default.find({
        status: 'active', 
        endsAt: { $gt: new Date() }
      });
      console.log('Active polls:', activePolls.length);
      
      if (activePolls.length > 0) {
        console.log('First active poll details:');
        console.log('- Title:', activePolls[0].title);
        console.log('- Status:', activePolls[0].status);
        console.log('- Ends At:', activePolls[0].endsAt);
        console.log('- Conflicting Applications:', activePolls[0].conflictingApplications?.length || 0);
        
        if (activePolls[0].conflictingApplications?.length > 0) {
          console.log('- First conflict item:', JSON.stringify(activePolls[0].conflictingApplications[0], null, 2));
        }
      } else {
        console.log('No active polls found');
        
        if (totalPolls.length > 0) {
          console.log('All polls:');
          totalPolls.forEach((poll, index) => {
            console.log(`${index + 1}. ${poll.title} - Status: ${poll.status} - Ends: ${poll.endsAt}`);
          });
        }
      }
    } catch (error) {
      console.error('Error checking polls:', error);
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
