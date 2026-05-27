const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Database connection
const mongoUri = process.env.MONGODB_URI || 
                 process.env.MONGO_URI || 
                 "mongodb://localhost:27017/event-management";

async function createSuperAdmin() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Define User schema (simplified version)
    const userSchema = new mongoose.Schema({
      name: String,
      email: { type: String, unique: true },
      password: String,
      role: String,
      status: String,
      type: String,
      createdAt: Date,
      updatedAt: Date
    });

    const User = mongoose.model('User', userSchema);

    // Check if superadmin already exists
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });
    if (existingSuperAdmin) {
      console.log('Super admin already exists:', existingSuperAdmin.email);
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('Admin@123', 10);
    console.log('Password hashed successfully');

    // Create super admin
    const superAdmin = new User({
      name: 'Srinu',
      email: 'admin@gmail.com',
      password: hashedPassword,
      role: 'superadmin',
      status: 'active',
      type: 'individual',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await superAdmin.save();
    console.log('✅ Super admin created successfully!');
    console.log('📧 Email: admin@gmail.com');
    console.log('🔑 Password: Admin@123');

    // Verify creation
    const createdAdmin = await User.findOne({ role: 'superadmin' });
    console.log('✅ Verification - Super admin found in database:', createdAdmin.email);

  } catch (error) {
    console.error('❌ Error creating super admin:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

createSuperAdmin();
