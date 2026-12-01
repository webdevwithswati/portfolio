const mongoose = require("mongoose");

async function connectDB() {
try {
const conn = await mongoose.connect(process.env.MONGO_URI);
console.log("MongoDB Connected:", conn.connection.host);
} catch (error) {
console.error("MongoDB connection failed:", error.message);
console.error(error.stack);
process.exit(1);
}
}

module.exports = connectDB;
