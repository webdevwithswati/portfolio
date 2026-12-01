
const express = require("express");
const router = express.Router();

const Bill = require("../models/Bill");
const Product = require("../models/Product");

// GET FORECAST DATA
const getForecastData = async () => {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 30);

  const [bills, products] = await Promise.all([
    Bill.find({ createdAt: { $gte: startDate } }).lean(),
    Product.find().lean()
  ]);

  const productSales = {};

  let totalRevenue = 0;
  let totalProfit = 0;
  let totalUnitsSold = 0;

  bills.forEach((bill) => {
    bill.items.forEach((item) => {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      const cost = Number(item.costPrice) || 0;

      const revenue = price * quantity;
      const profit = (price - cost) * quantity;

      totalRevenue += revenue;
      totalProfit += profit;
      totalUnitsSold += quantity;

      const productId = item.product
        ? item.product.toString()
        : item.name;

      if (!productSales[productId]) {
        productSales[productId] = {
          productId,
          name: item.name,
          quantitySold: 0,
          revenue: 0,
          profit: 0
        };
      }

      productSales[productId].quantitySold += quantity;
      productSales[productId].revenue += revenue;
      productSales[productId].profit += profit;
    });
  });

  return {
    bills,
    products,
    productSales,
    totalRevenue,
    totalProfit,
    totalUnitsSold
  };
};

// SALES REPORT
// GET /api/forecast/reports?from=2026-11-01&to=2026-11-18
router.get("/reports", async (req, res) => {
  try {
    const { from, to } = req.query;

    let startDate;
    let endDate;

    if (from && to) {
      startDate = new Date(`${from}T00:00:00`);
      endDate = new Date(`${to}T00:00:00`);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        startDate > endDate
      ) {
        return res.status(400).json({
          message: "Please provide valid date range."
        });
      }

      // Include the complete end date
      endDate.setDate(endDate.getDate() + 1);
    } else {
      endDate = new Date();
      startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
    }

    const bills = await Bill.find({
      createdAt: {
        $gte: startDate,
        $lt: endDate
      }
    }).sort({ createdAt: -1 }).lean();

    let totalRevenue = 0;
    let totalProfit = 0;
    let totalUnitsSold = 0;

    const dailySales = {};
    const productSales = {};

    bills.forEach((bill) => {
      bill.items.forEach((item) => {
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        const cost = Number(item.costPrice) || 0;

        const revenue = price * quantity;
        const profit = (price - cost) * quantity;

        totalRevenue += revenue;
        totalProfit += profit;
        totalUnitsSold += quantity;

        const date = new Date(bill.createdAt)
          .toISOString()
          .slice(0, 10);

        if (!dailySales[date]) {
          dailySales[date] = {
            date,
            bills: 0,
            revenue: 0,
            profit: 0,
            unitsSold: 0
          };
        }

        dailySales[date].revenue += revenue;
        dailySales[date].profit += profit;
        dailySales[date].unitsSold += quantity;

        const productId = item.product
          ? item.product.toString()
          : item.name;

        if (!productSales[productId]) {
          productSales[productId] = {
            name: item.name,
            quantitySold: 0,
            revenue: 0,
            profit: 0
          };
        }

        productSales[productId].quantitySold += quantity;
        productSales[productId].revenue += revenue;
        productSales[productId].profit += profit;
      });

      const billDate = new Date(bill.createdAt)
        .toISOString()
        .slice(0, 10);

      if (dailySales[billDate]) {
        dailySales[billDate].bills += 1;
      }
    });

    res.json({
      period: {
        from: startDate,
        to: new Date(endDate.getTime() - 1)
      },
      summary: {
        totalBills: bills.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),
        totalUnitsSold
      },
      dailySales: Object.values(dailySales).sort(
        (a, b) => a.date.localeCompare(b.date)
      ),
      productSales: Object.values(productSales).sort(
        (a, b) => b.revenue - a.revenue
      ),
      bills
    });
  } catch (error) {
    console.error("Sales report error:", error);

    res.status(500).json({
      message: "Unable to generate sales report."
    });
  }
});

// OVERALL SALES FORECAST
router.get("/", async (req, res) => {
  try {
    const data = await getForecastData();

    const averageDailyRevenue = data.totalRevenue / 30;
    const averageDailyProfit = data.totalProfit / 30;
    const averageDailyUnits = data.totalUnitsSold / 30;

    const bestSellingProducts = Object.values(data.productSales)
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 5);

    res.json({
      period: "Last 30 days",
      forecastPeriod: "Next 7 days",
      totalBills: data.bills.length,
      totalRevenue: Number(data.totalRevenue.toFixed(2)),
      totalProfit: Number(data.totalProfit.toFixed(2)),
      totalUnitsSold: data.totalUnitsSold,
      forecast: {
        estimatedRevenue: Number(
          (averageDailyRevenue * 7).toFixed(2)
        ),
        estimatedProfit: Number(
          (averageDailyProfit * 7).toFixed(2)
        ),
        estimatedUnits: Number(
          (averageDailyUnits * 7).toFixed(1)
        )
      },
      bestSellingProducts
    });
  } catch (error) {
    console.error("Forecast error:", error);

    res.status(500).json({
      message: "Unable to generate sales forecast."
    });
  }
});

// PRODUCT-WISE DEMAND FORECAST
router.get("/products", async (req, res) => {
  try {
    const data = await getForecastData();

    const result = data.products.map((product) => {
      const sales = data.productSales[product._id.toString()];
      const quantitySold = sales ? sales.quantitySold : 0;
      const dailyAverage = quantitySold / 30;

      return {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        category: product.category,
        currentStock: product.stock,
        quantitySoldLast30Days: quantitySold,
        estimatedDemandNext7Days: Number(
          (dailyAverage * 7).toFixed(1)
        ),
        averageDailyDemand: Number(
          dailyAverage.toFixed(2)
        )
      };
    });

    result.sort(
      (a, b) =>
        b.estimatedDemandNext7Days -
        a.estimatedDemandNext7Days
    );

    res.json(result);
  } catch (error) {
    console.error("Product forecast error:", error);

    res.status(500).json({
      message: "Unable to generate product forecast."
    });
  }
});

// SMART STOCK REORDER RECOMMENDATIONS
router.get("/recommendations", async (req, res) => {
  try {
    const data = await getForecastData();

    const recommendations = data.products
      .map((product) => {
        const sales = data.productSales[
          product._id.toString()
        ];

        const quantitySold = sales ? sales.quantitySold : 0;
        const dailyAverage = quantitySold / 30;

        const daysRemaining =
          dailyAverage > 0
            ? product.stock / dailyAverage
            : null;

        const estimated7DayDemand = Math.ceil(
          dailyAverage * 7
        );

        let status = "Healthy";

        if (product.stock <= product.reorderLevel) {
          status = "Reorder Now";
        } else if (
          daysRemaining !== null &&
          daysRemaining <= 7
        ) {
          status = "Low Stock Soon";
        }

        const suggestedOrderQuantity = Math.max(
          0,
          Math.ceil(dailyAverage * 14 - product.stock)
        );

        return {
          _id: product._id,
          name: product.name,
          sku: product.sku,
          currentStock: product.stock,
          reorderLevel: product.reorderLevel,
          averageDailyDemand: Number(
            dailyAverage.toFixed(2)
          ),
          estimated7DayDemand,
          daysRemaining:
            daysRemaining === null
              ? null
              : Number(daysRemaining.toFixed(1)),
          suggestedOrderQuantity,
          status
        };
      })
      .filter((product) => product.status !== "Healthy")
      .sort((a, b) => {
        if (a.status === "Reorder Now") return -1;
        if (b.status === "Reorder Now") return 1;
        return 0;
      });

    res.json(recommendations);
  } catch (error) {
    console.error("Stock recommendation error:", error);

    res.status(500).json({
      message: "Unable to generate stock recommendations."
    });
  }
});

module.exports = router;
