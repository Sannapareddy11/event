require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Now the environment variables should be loaded
const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

console.log('🔍 Checking environment variables...');
console.log('MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('MONGO_URI exists:', !!process.env.MONGO_URI);

if (!mongoUri) {
  console.log('❌ No MongoDB URI found in environment variables');
  console.log('Please check your .env file contains MONGODB_URI or MONGO_URI');
  process.exit(1);
}

async function createAtlasSuperAdmin() {
  try {
    console.log('🌐 Connecting to MongoDB Atlas...');
    console.log('URI (hidden):', mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
    
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to Atlas');
    console.log('📊 Database:', mongoose.connection.name);
    console.log('🌐 Host:', mongoose.connection.host);

    const User = require('./models/User');

    // Check existing users in Atlas
    const totalUsers = await User.countDocuments();
    console.log('👥 Total users in Atlas:', totalUsers);

    // Check for existing superadmin in Atlas
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      console.log('✅ Super admin already exists in Atlas:', existingSuperAdmin.email);
      console.log('🆔 ID:', existingSuperAdmin._id);
      return;
    }

    console.log('❌ No super admin found in Atlas. Creating one...');

    // Hash password
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    console.log('🔐 Password hashed for Atlas');

    // Create super admin in Atlas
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
    console.log('✅ Super admin created in MongoDB Atlas!');
    console.log('📧 Email: admin@gmail.com');
    console.log('🔑 Password: Admin@123');

    // Verify creation in Atlas
    const createdAdmin = await User.findOne({ role: 'superadmin' });
    if (createdAdmin) {
      console.log('✅ Verification successful - Super admin exists in Atlas');
      console.log('🆔 Atlas User ID:', createdAdmin._id);
      console.log('📊 Total users after creation:', await User.countDocuments());
    }

  } catch (error) {
    console.error('❌ Error creating super admin in Atlas:', error.message);
    console.error('📋 Full error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Atlas connection closed');
  }
}

createAtlasSuperAdmin();
