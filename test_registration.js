const axios = require('axios');

// Test registration with sample data
const testData = {
  email: "test@example.com",
  username: "testuser123",
  password: "TestPass123!",
  conPassword: "TestPass123!",
  phone: "1234567890",
  work: "Developer",
  role: "mentee"
};

async function testRegistration() {
  try {
    console.log('Testing registration with data:', testData);
    
    const response = await axios.post('http://localhost:5000/register', testData);
    console.log('Success:', response.data);
  } catch (error) {
    console.log('Error response:', error.response?.data);
    console.log('Error status:', error.response?.status);
    console.log('Error message:', error.message);
  }
}

testRegistration();
