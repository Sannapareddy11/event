require('dotenv').config();
const fetch = require('node-fetch');

async function testDirectLogin() {
  try {
    console.log('🧪 Testing direct login to backend...');
    
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        email: 'admin@gmail.com',
        password: 'Admin@123'
      })
    });

    console.log('📊 Response status:', response.status);
    console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));
    
    const text = await response.text();
    console.log('📄 Response body:', text);
    
    try {
      const json = JSON.parse(text);
      console.log('📋 Parsed JSON:', json);
    } catch (e) {
      console.log('❌ Failed to parse JSON:', e.message);
    }

  } catch (error) {
    console.error('❌ Direct login test failed:', error.message);
  }
}

testDirectLogin();
