const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Database connection
const mongoUri = process.env.MONGODB_URI || 
                 process.env.MONGO_URI || 
                 "mongodb://localhost:27017/event-management";

async function testLogin() {
  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    const User = require('./models/User');

    // Find the super admin
    const user = await User.findOne({ email: 'admin@gmail.com' });
    if (!user) {
      console.log('❌ User not found in database');
      return;
    }

    console.log('✅ User found:');
    console.log('📧 Email:', user.email);
    console.log('🔑 Role:', user.role);
    console.log('📊 Status:', user.status);
    console.log('🆔 ID:', user._id);

    // Test password verification
    const isPasswordValid = await bcrypt.compare('Admin@123', user.password);
    console.log('🔐 Password verification:', isPasswordValid ? '✅ Valid' : '❌ Invalid');

    if (isPasswordValid) {
      console.log('✅ Login should work with these credentials');
    } else {
      console.log('❌ Password mismatch - this is the issue');
      
      // Fix the password
      console.log('🔧 Fixing password...');
      const newHashedPassword = await bcrypt.hash('Admin@123', 10);
      user.password = newHashedPassword;
      await user.save();
      console.log('✅ Password fixed and saved');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

testLogin();
