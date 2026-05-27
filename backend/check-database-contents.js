require('dotenv').config();
const mongoose = require('mongoose');

async function checkDatabaseContents() {
  try {
    console.log('🔍 Checking database connection and contents...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log('📊 Database name:', mongoose.connection.name);
    console.log('🌐 Host:', mongoose.connection.host);
    
    // List all collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('📁 Collections found:', collections.map(c => c.name));
    
    // Check users collection
    const User = require('./models/User');
    const totalUsers = await User.countDocuments();
    console.log('👥 Total users in database:', totalUsers);
    
    // Find all users
    const allUsers = await User.find({});
    console.log('👤 All users:');
    allUsers.forEach(user => {
      console.log(`  📧 ${user.email} | 🔑 ${user.role} | 📊 ${user.status}`);
    });
    
    // Check specifically for super admin
    const superAdmin = await User.findOne({ email: 'admin@gmail.com' });
    if (superAdmin) {
      console.log('✅ Super admin found:', superAdmin.email);
    } else {
      console.log('❌ Super admin NOT found with email admin@gmail.com');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
  }
}

checkDatabaseContents();
