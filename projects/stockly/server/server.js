
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const mongoose = require("mongoose");

const productRoutes = require("./routes/productRoutes");
const billRoutes = require("./routes/billRoutes");
const authRoutes = require("./routes/authRoutes");
const forecastRoutes = require("./routes/forecastRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const purchaseRoutes = require("./routes/purchaseRoutes");

const { authMiddleware } = require("./middleware/authMiddleware");
const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// Public routes
app.use("/api/auth", authRoutes);

// Protected routes
app.use("/api/products", authMiddleware, productRoutes);
app.use("/api/bills", authMiddleware, billRoutes);
app.use("/api/forecast", authMiddleware, forecastRoutes);
app.use("/api/suppliers", authMiddleware, supplierRoutes);
app.use("/api/purchases", authMiddleware, purchaseRoutes);

// Home
app.get("/", (req, res) => {
  res.json({
    message: "Stockly API is running"
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    message: "Stockly API is running",
    database:
      mongoose.connection.readyState === 1
        ? "Connected"
        : "Disconnected"
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
