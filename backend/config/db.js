const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    let mongoUri = process.env.MONGODB_URI || 
                   process.env.MONGO_URI || 
                   "mongodb://localhost:27017/event-management";
    
    console.log(" Attempting to connect to MongoDB...");
    
    // Add connection options for better reliability
    const options = {
      serverSelectionTimeoutMS: 15000, // 15 seconds timeout for Atlas
      socketTimeoutMS: 45000, // 45 seconds timeout
      retryWrites: true, // Enable retry writes for Atlas
      w: 'majority' // Write concern for Atlas
    };

    // Fix common URI syntax errors
    if (mongoUri.includes('/EventManagement=Cluster0')) {
      mongoUri = mongoUri.replace('/EventManagement=Cluster0', '/EventManagement?appName=Cluster0');
      console.log(" Fixed MongoDB URI syntax");
    }
    
    // Handle Atlas connection (both SRV and direct)
    if (mongoUri.includes('mongodb+srv://') || mongoUri.includes('mongodb://') && mongoUri.includes('mongodb.net')) {
      console.log(" Atlas connection detected, configuring for deployment...");
      
      // Add database name if missing for direct connections
      if (mongoUri.includes('mongodb://') && mongoUri.includes('/?') && !mongoUri.includes('/EventManagement')) {
        mongoUri = mongoUri.replace('/?', '/EventManagement?');
        console.log(" Added database name: EventManagement");
      }
      
      console.log(" Connection Type: Atlas (Live)");
      console.log(" Database:", mongoUri.includes('/EventManagement') ? 'EventManagement' : mongoUri.split('/').pop().split('?')[0]);
      console.log(" Connection String (hidden):", mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
      
      // Try connecting to Atlas
      await mongoose.connect(mongoUri, options);
      console.log(" MongoDB connected successfully");
      console.log(" Database:", mongoose.connection.name);
      console.log(" Host:", mongoose.connection.host);
      return; // Success, exit function
    }
    
    console.log(" Connection Type:", mongoUri.includes('mongodb+srv://') ? 'Atlas (Live)' : 'Local');
    console.log(" Database:", mongoUri.split('/').pop().split('?')[0]);
    console.log(" Connection String (hidden):", mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@'));
    
    await mongoose.connect(mongoUri, options);
    console.log(" MongoDB connected successfully");
    console.log(" Database:", mongoose.connection.name);
    console.log(" Host:", mongoose.connection.host);
    
  } catch (error) {
    console.error(" MongoDB connection failed:");
    console.error("Error:", error.message);
    
    // Check if it's an authentication error
    if (error.code === 8000 || error.codeName === 'AtlasError') {
      console.error(" Authentication failed - Check username/password in .env file");
      console.error(" Go to MongoDB Atlas → Database Access → Reset password");
    }
    
    // Check if it's a DNS SRV error
    if (error.code === 'EDNS' || error.message.includes('querySrv')) {
      console.error(" DNS SRV error - Try using direct connection format");
      console.error(" Replace mongodb+srv:// with mongodb:// and include replica nodes");
    }
    
    // Check if it's an IP whitelist error
    if (error.message.includes('whitelist')) {
      console.error(" IP Whitelist error - Check Network Access in MongoDB Atlas");
      console.error(" Add 0.0.0.0/0 to allow all IPs or add your specific IP");
    }
    
    // Check if it's a network error
    if (error.code === 'ECONNREFUSED') {
      console.error(" Network error - Check connection string or network");
    }
    
    process.exit(1);
  }
};

module.exports = connectDB;