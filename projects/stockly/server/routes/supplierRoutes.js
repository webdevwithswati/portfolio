
const express = require("express");
const router = express.Router();

const Supplier = require("../models/Supplier");
const { adminOnly } = require("../middleware/authMiddleware");

// Get suppliers
router.get("/", async (req, res) => {
  try {
    const suppliers = await Supplier.find({
      isActive: true
    }).sort({ name: 1 });

    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add supplier
router.post("/", adminOnly, async (req, res) => {
  try {
    const {
      name,
      contactPerson,
      phone,
      email,
      address,
      gstin,
      notes
    } = req.body;

    if (!String(name || "").trim()) {
      return res.status(400).json({
        message: "Supplier name is required."
      });
    }

    const supplier = await Supplier.create({
      name,
      contactPerson,
      phone,
      email,
      address,
      gstin,
      notes
    });

    res.status(201).json(supplier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update supplier
router.put("/:id", adminOnly, async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    res.json(supplier);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Archive supplier
router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    res.json({
      message: "Supplier archived successfully."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
