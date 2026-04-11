import mongoose from 'mongoose';

// Bypass TLS certificate validation — needed for Node 24 + OpenSSL 3 with MongoDB Atlas
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
