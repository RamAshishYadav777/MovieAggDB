const mongoose = require('mongoose');

// db connection function
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URL);
    console.log(`db connected`);
  } catch (error) {
    console.error(`db error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
