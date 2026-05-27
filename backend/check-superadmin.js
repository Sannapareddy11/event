const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Database connection - use the exact same connection as your app
const mongoUri = process.env.MONGODB_URI || 
                 process.env.MONGO_URI || 
                 "mongodb://localhost:27017/event-management";

async function checkAndCreateSuperAdmin() {
  try {
    console.log('Connecting to MongoDB with URI:', mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');
    console.log('📊 Database:', mongoose.connection.name);
    console.log('🌐 Host:', mongoose.connection.host);

    // Get the actual User model from your existing models
    const User = require('./models/User');

    // Check if any users exist
    const totalUsers = await User.countDocuments();
    console.log('👥 Total users in database:', totalUsers);

    // Check for superadmin
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      console.log('✅ Super admin found:', existingSuperAdmin.email);
      console.log('🔑 Role:', existingSuperAdmin.role);
      console.log('📧 Email:', existingSuperAdmin.email);
      console.log('🆔 ID:', existingSuperAdmin._id);
      return;
    }

    console.log('❌ No super admin found. Creating one...');

    // Hash the password
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    console.log('🔐 Password hashed successfully');

    // Create super admin with all required fields
    const superAdmin = new User({
      name: 'Srinu',
      email: 'admin@gmail.com',
      password: hashedPassword,
      role: 'superadmin',
      status: 'active',
      type: 'individual',
      company: {
        name: 'Platform Administration',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        dateFormat: 'en-IN'
      },
      subscription: null,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await superAdmin.save();
    console.log('✅ Super admin created successfully!');
    console.log('📧 Email: admin@gmail.com');
    console.log('🔑 Password: Admin@123');
    console.log('🆔 User ID:', superAdmin._id);

    // Verify creation
    const createdAdmin = await User.findOne({ role: 'superadmin' });
    if (createdAdmin) {
      console.log('✅ Verification successful - Super admin exists in database');
      console.log('📊 Total users after creation:', await User.countDocuments());
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('📋 Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

checkAndCreateSuperAdmin();
