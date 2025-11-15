// Test script to verify display name logic
const getDisplayName = (user) => {
  if (user.userType === 'Vendor') {
    return user.companyName;
  } else if (user.userType === 'Admin' || user.userType === 'EventsOffice') {
    return user.username;
  } else {
    // GUC users (Student, Staff, TA, Professor, Pending)
    return user.fullName || `${user.firstName} ${user.lastName}`;
  }
};

// Test cases
const testUsers = [
  {
    userType: 'Student',
    firstName: 'John',
    lastName: 'Doe',
    username: 'john_doe',
    companyName: null
  },
  {
    userType: 'Vendor',
    firstName: null,
    lastName: null,
    username: 'vendor_user',
    companyName: 'Test Company'
  },
  {
    userType: 'Admin',
    firstName: null,
    lastName: null,
    username: 'admin_user',
    companyName: null
  },
  {
    userType: 'EventsOffice',
    firstName: null,
    lastName: null,
    username: 'events_user',
    companyName: null
  },
  {
    userType: 'Professor',
    firstName: 'Jane',
    lastName: 'Smith',
    fullName: 'Dr. Jane Smith',
    username: 'jane_smith',
    companyName: null
  }
];

console.log('🧪 Testing Display Name Logic...\n');

testUsers.forEach((user, index) => {
  const displayName = getDisplayName(user);
  console.log(`${index + 1}. ${user.userType}: "${displayName}"`);
});

console.log('\n✅ Display name logic test completed!');
console.log('\n📋 Expected Results:');
console.log('• Student: "John Doe" (firstName + lastName)');
console.log('• Vendor: "Test Company" (companyName)');
console.log('• Admin: "admin_user" (username)');
console.log('• EventsOffice: "events_user" (username)');
console.log('• Professor: "Dr. Jane Smith" (fullName if available)');
