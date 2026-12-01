
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Purchase = require("../models/Purchase");
const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const { adminOnly } = require("../middleware/authMiddleware");

// Purchase history
router.get("/", async (req, res) => {
  try {
    const purchases = await Purchase.find()
      .populate("supplier", "name phone email")
      .sort({ createdAt: -1 })
      .limit(500);

    res.json(purchases);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create purchase and update stock
router.post("/", adminOnly, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      supplier: supplierId,
      items,
      gstRate = 0,
      notes = ""
    } = req.body;

    if (!mongoose.isValidObjectId(supplierId)) {
      return res.status(400).json({
        message: "Select a valid supplier."
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Add at least one product."
      });
    }

    const rate = Number(gstRate);

    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      return res.status(400).json({
        message: "GST rate must be between 0 and 100."
      });
    }

    let createdPurchase;

    await session.withTransaction(async () => {
      const supplier = await Supplier.findOne({
        _id: supplierId,
        isActive: true
      }).session(session);

      if (!supplier) {
        throw new Error("Supplier not found or inactive.");
      }

      const normalizedItems = [];
      let subtotal = 0;

      for (const item of items) {
        if (!mongoose.isValidObjectId(item.product)) {
          throw new Error("A selected product is invalid.");
        }

        const quantity = Number(item.quantity);
        const costPrice = Number(item.costPrice);

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error("Purchase quantity must be a positive whole number.");
        }

        if (!Number.isFinite(costPrice) || costPrice < 0) {
          throw new Error("Cost price must be zero or greater.");
        }

        const product = await Product.findById(item.product).session(session);

        if (!product) {
          throw new Error("One of the selected products no longer exists.");
        }

        const total = quantity * costPrice;
        subtotal += total;

        normalizedItems.push({
          product: product._id,
          productName: product.name,
          sku: product.sku,
          quantity,
          costPrice,
          total
        });

        product.stock = Number(product.stock || 0) + quantity;
        product.costPrice = costPrice;

        await product.save({ session });
      }

      const gstAmount = Number(
        (subtotal * rate / 100).toFixed(2)
      );

      const grandTotal = Number(
        (subtotal + gstAmount).toFixed(2)
      );

      const purchaseNumber =
        `PUR-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

      const docs = await Purchase.create([{
        purchaseNumber,
        supplier: supplier._id,
        supplierName: supplier.name,
        items: normalizedItems,
        subtotal: Number(subtotal.toFixed(2)),
        gstRate: rate,
        gstAmount,
        grandTotal,
        notes
      }], { session });

      createdPurchase = docs[0];
    });

    const result = await Purchase.findById(createdPurchase._id)
      .populate("supplier", "name phone email");

    res.status(201).json({
      message: "Purchase saved and stock updated successfully.",
      purchase: result
    });

  } catch (error) {
    res.status(400).json({
      message: error.message || "Unable to save purchase."
    });
  } finally {
    await session.endSession();
  }
});

module.exports = router;
