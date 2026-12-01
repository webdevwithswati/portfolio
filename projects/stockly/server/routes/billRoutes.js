
const express = require("express");
const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");

const router = express.Router();

const Product = require("../models/Product");
const Bill = require("../models/Bill");

// CREATE BILL
router.post("/", async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { items, gstRate = 0 } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Please add at least one product."
      });
    }

    if (
      !Number.isFinite(Number(gstRate)) ||
      Number(gstRate) < 0 ||
      Number(gstRate) > 100
    ) {
      return res.status(400).json({
        message: "Invalid GST rate."
      });
    }

    let savedBill;

    await session.withTransaction(async () => {
      const billItems = [];
      let subtotal = 0;

      for (const item of items) {
        const quantity = Number(item.quantity);

        if (
          !item.productId ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          throw new Error("Invalid product or quantity.");
        }

        const product = await Product.findById(item.productId)
          .session(session);

        if (!product) {
          throw new Error("Product not found.");
        }

        if (product.stock < quantity) {
          throw new Error(
            `Not enough stock for ${product.name}. Available: ${product.stock}`
          );
        }

        const price = Number(product.sellingPrice);
        const costPrice = Number(product.costPrice) || 0;
        const total = price * quantity;

        const updated = await Product.updateOne(
          {
            _id: product._id,
            stock: { $gte: quantity }
          },
          {
            $inc: { stock: -quantity }
          },
          { session }
        );

        if (updated.modifiedCount !== 1) {
          throw new Error(`Stock update failed for ${product.name}.`);
        }

        billItems.push({
          product: product._id,
          name: product.name,
          quantity,
          unit: product.unit || "Piece",
          price,
          costPrice,
          total
        });

        subtotal += total;
      }

      const rate = Number(gstRate);
      const gstAmount = (subtotal * rate) / 100;
      const grandTotal = subtotal + gstAmount;

      const newBill = new Bill({
        invoiceNumber: `INV-${Date.now()}`,
        items: billItems,
        subtotal,
        gstRate: rate,
        gstAmount,
        grandTotal
      });

      savedBill = await newBill.save({ session });
    });

    res.status(201).json({
      message: "Bill created successfully!",
      bill: savedBill
    });

  } catch (error) {
    res.status(400).json({
      message: error.message || "Could not create bill."
    });

  } finally {
    await session.endSession();
  }
});

// GET ALL BILLS
router.get("/", async (req, res) => {
  try {
    const bills = await Bill.find()
      .sort({ createdAt: -1 })
      .populate("items.product", "name sku");

    res.json(bills);

  } catch (error) {
    res.status(500).json({
      message: "Could not fetch bills."
    });
  }
});

// DOWNLOAD PDF INVOICE
router.get("/:id/pdf", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid invoice ID."
      });
    }

    const bill = await Bill.findById(req.params.id)
      .populate("items.product", "name sku");

    if (!bill) {
      return res.status(404).json({
        message: "Invoice not found."
      });
    }

    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
      bufferPages: true
    });

    const safeInvoiceNumber = String(
      bill.invoiceNumber || "invoice"
    ).replace(/[^a-zA-Z0-9_-]/g, "_");

    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeInvoiceNumber}.pdf"`
    );

    doc.on("error", (error) => {
      console.error("PDF generation error:", error);

      if (!res.headersSent) {
        res.status(500).end("PDF generation failed.");
      } else {
        res.destroy(error);
      }
    });

    doc.pipe(res);

    // HEADER
    doc
      .fontSize(25)
      .fillColor("#2563eb")
      .font("Helvetica-Bold")
      .text("STOCKLY", 45, 45);

    doc
      .fontSize(10)
      .fillColor("#64748b")
      .font("Helvetica")
      .text("Retail Inventory & Billing Management", 45, 76);

    doc
      .fontSize(20)
      .fillColor("#111827")
      .font("Helvetica-Bold")
      .text("TAX INVOICE", 350, 48, {
        width: 200,
        align: "right"
      });

    doc
      .moveTo(45, 105)
      .lineTo(550, 105)
      .strokeColor("#cbd5e1")
      .stroke();

    // INVOICE DETAILS
    const invoiceDate = new Date(bill.createdAt);

    doc
      .fontSize(11)
      .fillColor("#111827")
      .font("Helvetica-Bold")
      .text("Invoice Number:", 45, 125);

    doc
      .font("Helvetica")
      .text(String(bill.invoiceNumber), 150, 125);

    doc
      .font("Helvetica-Bold")
      .text("Invoice Date:", 45, 145);

    doc
      .font("Helvetica")
      .text(
        invoiceDate.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        }),
        150,
        145
      );

    // TABLE HEADER
    let y = 195;

    doc
      .rect(45, y, 505, 28)
      .fill("#1e293b");

    doc
      .fillColor("#ffffff")
      .fontSize(9)
      .font("Helvetica-Bold");

    doc.text("Product", 53, y + 9, { width: 175 });
    doc.text("Qty", 235, y + 9, { width: 40 });
    doc.text("Price", 290, y + 9, { width: 85 });
    doc.text("Total", 430, y + 9, {
      width: 105,
      align: "right"
    });

    y += 28;

    // TABLE ITEMS
    doc.font("Helvetica").fontSize(9);

    for (const item of bill.items) {
      if (y > 680) {
        doc.addPage();
        y = 55;
      }

      const rowHeight = 28;

      doc
        .fillColor("#111827")
        .text(String(item.name), 53, y + 9, {
          width: 175
        });

      doc.text(
        `${item.quantity} ${item.unit || "Piece"}`,
        235,
        y + 9,
        { width: 45 }
      );

      doc.text(
        `Rs. ${Number(item.price).toFixed(2)}`,
        290,
        y + 9,
        { width: 100 }
      );

      doc.text(
        `Rs. ${Number(item.total).toFixed(2)}`,
        430,
        y + 9,
        { width: 105, align: "right" }
      );

      y += rowHeight;

      doc
        .moveTo(45, y)
        .lineTo(550, y)
        .strokeColor("#e2e8f0")
        .stroke();
    }

    // TOTALS
    y += 25;

    if (y > 690) {
      doc.addPage();
      y = 55;
    }

    const drawTotal = (label, value, bold = false) => {
      doc
        .font(bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(bold ? 12 : 10)
        .fillColor("#111827")
        .text(label, 330, y, { width: 100 });

      doc.text(
        `Rs. ${Number(value).toFixed(2)}`,
        430,
        y,
        { width: 105, align: "right" }
      );

      y += bold ? 25 : 20;
    };

    drawTotal("Subtotal", bill.subtotal);
    drawTotal(
      `GST (${bill.gstRate || 0}%)`,
      bill.gstAmount
    );

    doc
      .moveTo(330, y - 5)
      .lineTo(550, y - 5)
      .strokeColor("#2563eb")
      .stroke();

    drawTotal("Grand Total", bill.grandTotal, true);

    // FOOTER
    doc
      .fontSize(10)
      .fillColor("#64748b")
      .font("Helvetica")
      .text(
        "Thank you for shopping with us!",
        45,
        750,
        {
          width: 505,
          align: "center"
        }
      );

    doc.end();

  } catch (error) {
    console.error("Invoice PDF error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        message: "Could not generate invoice PDF."
      });
    }
  }
});

// GET SINGLE BILL
router.get("/:id", async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate("items.product", "name sku");

    if (!bill) {
      return res.status(404).json({
        message: "Bill not found."
      });
    }

    res.json(bill);

  } catch (error) {
    res.status(400).json({
      message: "Could not fetch bill."
    });
  }
});

module.exports = router;
