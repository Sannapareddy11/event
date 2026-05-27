require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

async function createAdminInCorrectDatabase() {
  try {
    console.log('🔍 Creating super admin in EventManagement database...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log('📊 Database name:', mongoose.connection.name);
    
    const User = require('./models/User');
    
    // Check existing users in EventManagement database
    const totalUsers = await User.countDocuments();
    console.log('👥 Total users in EventManagement database:', totalUsers);
    
    // Check for existing superadmin in EventManagement database
    const existingSuperAdmin = await User.findOne({ email: 'admin@gmail.com' });
    if (existingSuperAdmin) {
      console.log('✅ Super admin already exists in EventManagement database:', existingSuperAdmin.email);
      return;
    }

    console.log('❌ No super admin found in EventManagement database. Creating one...');

    // Hash password
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    console.log('🔐 Password hashed for EventManagement database');

    // Create super admin in EventManagement database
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
    console.log('✅ Super admin created in EventManagement database!');
    console.log('📧 Email: admin@gmail.com');
    console.log('🔑 Password: Admin@123');

    // Verify creation in EventManagement database
    const createdAdmin = await User.findOne({ email: 'admin@gmail.com' });
    if (createdAdmin) {
      console.log('✅ Verification successful - Super admin exists in EventManagement database');
      console.log('🆔 EventManagement User ID:', createdAdmin._id);
      console.log('📊 Total users after creation:', await User.countDocuments());
    }

  } catch (error) {
    console.error('❌ Error creating super admin in EventManagement database:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 EventManagement database connection closed');
  }
}

createAdminInCorrectDatabase();
