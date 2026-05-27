require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcrypt');

async function debugLogin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🔍 Debugging login process...');

    // Find the super admin
    const user = await User.findOne({ email: 'admin@gmail.com' });
    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:');
    console.log('📧 Email:', user.email);
    console.log('🔑 Role:', user.role);
    console.log('📊 Status:', user.status);
    console.log('🆔 ID:', user._id);

    // Test password verification
    const testPassword = 'Admin@123';
    const isPasswordValid = await bcrypt.compare(testPassword, user.password);
    console.log('🔐 Password test:', isPasswordValid ? '✅ Valid' : '❌ Invalid');

    // Test what happens when we populate subscription
    const userWithSubscription = await User.findById(user._id).populate('subscription.plan');
    console.log('📋 User with subscription populated:', !!userWithSubscription.subscription?.plan);

    // Simulate the login process
    const jwt = require('jsonwebtoken');
    if (isPasswordValid) {
      const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
      console.log('🎫 Token generated successfully');
      
      const userObj = userWithSubscription.toObject();
      delete userObj.password;
      console.log('👤 User object ready for frontend:', {
        email: userObj.email,
        role: userObj.role,
        hasSubscription: !!userObj.subscription
      });
    }

  } catch (error) {
    console.error('❌ Debug error:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

debugLogin();
