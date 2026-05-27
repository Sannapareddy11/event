require('dotenv').config();

console.log('🔍 Debugging MongoDB URI configuration...');
console.log('MONGODB_URI:', process.env.MONGODB_URI ? 'SET' : 'NOT SET');
console.log('MONGO_URI:', process.env.MONGO_URI ? 'SET' : 'NOT SET');

const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
console.log('📡 Using URI:', mongoUri ? mongoUri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@') : 'NONE');

if (mongoUri) {
  // Extract database name from URI
  const uriParts = mongoUri.split('/');
  console.log('📊 URI parts:', uriParts);
  
  if (uriParts.length > 3) {
    const dbName = uriParts[3].split('?')[0];
    console.log('📊 Database name from URI:', dbName || 'NONE');
  } else {
    console.log('❌ URI format unexpected - no database name found');
  }
}
