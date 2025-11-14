// Simple test script to call the resend verification endpoint
// Usage: node scripts/test-resend.js user@example.com

import axios from 'axios';

const email = process.argv[2];
if (!email) {
  console.error('Usage: node scripts/test-resend.js <email>');
  process.exit(1);
}

const API_BASE = process.env.API_BASE || 'http://localhost:4000/api';

(async () => {
  try {
    const resp = await axios.post(`${API_BASE}/auth/resend-verification`, { email });
    console.log('Response:', resp.data);
  } catch (err) {
    if (err.response) {
      console.error('Error response:', err.response.status, err.response.data);
    } else {
      console.error('Request error:', err.message);
    }
    process.exit(1);
  }
})();
