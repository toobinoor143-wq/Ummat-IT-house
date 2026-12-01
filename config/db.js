const mongoose = require("mongoose");

const DEFAULT_MONGODB_URI = "mongodb://127.0.0.1:27017";
const DEFAULT_DB_NAME = "ummat_it_house";

async function connectDatabase() {
  const uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;
  const dbName = process.env.DB_NAME || DEFAULT_DB_NAME;

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected to database: ${mongoose.connection.name}`);
    return mongoose.connection;
  } catch (error) {
    throw new Error(`MongoDB connection failed: ${error.message}`, { cause: error });
  }
}

module.exports = connectDatabase;
