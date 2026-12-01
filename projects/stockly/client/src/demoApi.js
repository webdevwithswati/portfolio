const STORAGE_KEY = "stockly-demo-db-v1";
const TOKEN = "demo-token";

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(11, 20, 0, 0);
  return date.toISOString();
};

const seed = () => ({
  token: TOKEN,
  user: {
    id: "user-demo",
    name: "Swati Sah",
    email: "demo@stockly.app",
    password: "demo123",
    role: "admin"
  },
  products: [
    product("p1", "Aashirvaad Atta 5kg", "SKU-1001", "8901725000011", "Grocery", 210, 265, 18, 8, 12),
    product("p2", "Amul Butter 500g", "SKU-1002", "8901262010012", "Dairy", 240, 295, 6, 8, 9),
    product("p3", "Tata Salt 1kg", "SKU-1003", "8904043901019", "Grocery", 18, 28, 40, 12, 6),
    product("p4", "Dove Soap", "SKU-1004", "8901030704011", "Personal Care", 32, 49, 4, 10, 4),
    product("p5", "Parle-G Family Pack", "SKU-1005", "8901719100015", "Snacks", 22, 35, 26, 10, 3),
    product("p6", "Basmati Rice 5kg", "SKU-1006", "8906012345006", "Grocery", 340, 449, 11, 6, 2)
  ],
  bills: [],
  suppliers: [
    {
      _id: "s1",
      name: "Kolkata Wholesale Mart",
      contactPerson: "Rahul Das",
      phone: "9830011122",
      email: "rahul@kwmart.example",
      address: "Salt Lake, Kolkata",
      gstin: "19AABCU9603R1ZM",
      notes: "Weekly grocery supplier",
      isActive: true,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(20)
    }
  ],
  purchases: []
});

function product(id, name, sku, barcode, category, costPrice, sellingPrice, stock, reorderLevel, days) {
  return {
    _id: id,
    name,
    sku,
    barcode,
    category,
    unit: "Piece",
    costPrice,
    sellingPrice,
    stock,
    reorderLevel,
    createdAt: daysAgo(days),
    updatedAt: daysAgo(days)
  };
}

function loadDb() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved?.user && Array.isArray(saved.products)) return saved;
  } catch {
    /* use a fresh sample shop */
  }
  const db = seed();
  db.bills = sampleBills(db.products);
  saveDb(db);
  return db;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function sampleBills(products) {
  const byId = Object.fromEntries(products.map((item) => [item._id, item]));
  const specs = [
    { id: "b1", days: 2, gst: 5, lines: [["p1", 2], ["p3", 3], ["p5", 4]] },
    { id: "b2", days: 5, gst: 5, lines: [["p2", 1], ["p4", 2]] },
    { id: "b3", days: 8, gst: 12, lines: [["p6", 1], ["p1", 1], ["p5", 6]] },
    { id: "b4", days: 1, gst: 0, lines: [["p3", 5], ["p5", 2]] }
  ];

  return specs.map((spec) => {
    const items = spec.lines.map(([id, quantity]) => {
      const item = byId[id];
      return {
        product: item._id,
        name: item.name,
        quantity,
        unit: item.unit,
        price: item.sellingPrice,
        costPrice: item.costPrice,
        total: item.sellingPrice * quantity
      };
    });
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const gstAmount = Number(((subtotal * spec.gst) / 100).toFixed(2));
    return {
      _id: spec.id,
      invoiceNumber: `INV-DEMO-${spec.id.toUpperCase()}`,
      items,
      subtotal,
      gstRate: spec.gst,
      gstAmount,
      grandTotal: Number((subtotal + gstAmount).toFixed(2)),
      createdAt: daysAgo(spec.days),
      updatedAt: daysAgo(spec.days)
    };
  });
}

function json(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function readBody(init) {
  if (!init?.body) return {};
  try {
    return JSON.parse(init.body);
  } catch {
    return {};
  }
}

function authorized(init, db) {
  const header = init?.headers?.Authorization || init?.headers?.authorization || "";
  return header === `Bearer ${db.token}`;
}

function salesWindow(bills, start, end) {
  return bills.filter((bill) => {
    const time = new Date(bill.createdAt).getTime();
    return time >= start.getTime() && time < end.getTime();
  });
}

function summarize(bills) {
  let totalRevenue = 0;
  let totalProfit = 0;
  let totalUnitsSold = 0;
  const productSales = {};
  const dailySales = {};

  bills.forEach((bill) => {
    const date = new Date(bill.createdAt).toISOString().slice(0, 10);
    if (!dailySales[date]) {
      dailySales[date] = { date, bills: 0, revenue: 0, profit: 0, unitsSold: 0 };
    }
    dailySales[date].bills += 1;

    bill.items.forEach((item) => {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      const cost = Number(item.costPrice) || 0;
      const revenue = price * quantity;
      const profit = (price - cost) * quantity;
      totalRevenue += revenue;
      totalProfit += profit;
      totalUnitsSold += quantity;
      dailySales[date].revenue += revenue;
      dailySales[date].profit += profit;
      dailySales[date].unitsSold += quantity;

      const productId = item.product || item.name;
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

  return { totalRevenue, totalProfit, totalUnitsSold, productSales, dailySales };
}

function forecastPayload(db) {
  const start = new Date();
  start.setDate(start.getDate() - 30);
  const bills = db.bills.filter((bill) => new Date(bill.createdAt) >= start);
  const summary = summarize(bills);
  return { bills, summary };
}

function makePdf(bill) {
  const lines = [
    "STOCKLY",
    `Invoice ${bill.invoiceNumber}`,
    `Date ${new Date(bill.createdAt).toLocaleString("en-IN")}`,
    "",
    ...bill.items.map(
      (item) =>
        `${item.name}  x${item.quantity}  Rs ${Number(item.total).toFixed(2)}`
    ),
    "",
    `Subtotal Rs ${Number(bill.subtotal).toFixed(2)}`,
    `GST ${bill.gstRate}% Rs ${Number(bill.gstAmount).toFixed(2)}`,
    `Grand Total Rs ${Number(bill.grandTotal).toFixed(2)}`
  ];
  const content = lines
    .map((line, index) => {
      const text = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      const y = 760 - index * 18;
      return `BT /F1 12 Tf 48 ${y} Td (${text}) Tj ET`;
    })
    .join("\n");
  const objects = [
    "1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj",
    "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj",
    `3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >> >>endobj`,
    `4 0 obj<< /Length ${content.length} >>stream\n${content}\nendstream\nendobj`,
    "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj"
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object) => {
    offsets.push(pdf.length);
    pdf += `${object}\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

async function handle(url, init) {
  const parsed = new URL(url);
  const path = parsed.pathname.replace(/\/$/, "") || "/";
  const method = (init?.method || "GET").toUpperCase();
  const db = loadDb();
  const body = readBody(init);

  if (path !== "/api/auth/setup-status" && path !== "/api/auth/login" && path !== "/api/auth/register") {
    if (!authorized(init, db)) {
      return json(401, { message: "Please login again." });
    }
  }

  if (path === "/api/auth/setup-status" && method === "GET") {
    return json(200, { needsSetup: false });
  }

  if (path === "/api/auth/login" && method === "POST") {
    const email = String(body.email || "").toLowerCase().trim();
    if (email !== db.user.email || body.password !== db.user.password) {
      return json(401, { message: "Invalid email or password." });
    }
    return json(200, { message: "Login successful.", token: db.token, user: publicUser(db.user) });
  }

  if (path === "/api/auth/register" && method === "POST") {
    return json(403, { message: "Admin account already exists. Registration is disabled." });
  }

  if (path === "/api/auth/me" && method === "GET") {
    return json(200, { user: publicUser(db.user) });
  }

  if (path === "/api/auth/change-password" && method === "PUT") {
    if (!body.currentPassword || !body.newPassword) {
      return json(400, { message: "Please fill in all fields." });
    }
    if (body.currentPassword !== db.user.password) {
      return json(400, { message: "Current password is incorrect." });
    }
    if (String(body.newPassword).length < 6) {
      return json(400, { message: "New password must be at least 6 characters." });
    }
    db.user.password = body.newPassword;
    saveDb(db);
    return json(200, { message: "Password changed successfully." });
  }

  if (path === "/api/products" && method === "GET") {
    return json(200, db.products.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  }

  if (path === "/api/products" && method === "POST") {
    const created = {
      ...body,
      _id: `p${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.products.unshift(created);
    saveDb(db);
    return json(201, created);
  }

  const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch && method === "PUT") {
    const index = db.products.findIndex((item) => item._id === productMatch[1]);
    if (index < 0) return json(404, { message: "Product not found" });
    db.products[index] = { ...db.products[index], ...body, _id: productMatch[1], updatedAt: new Date().toISOString() };
    saveDb(db);
    return json(200, db.products[index]);
  }
  if (productMatch && method === "DELETE") {
    db.products = db.products.filter((item) => item._id !== productMatch[1]);
    saveDb(db);
    return json(200, { message: "Product deleted successfully." });
  }

  if (path === "/api/bills" && method === "GET") {
    return json(200, db.bills.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  }

  if (path === "/api/bills" && method === "POST") {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return json(400, { message: "Please add at least one product." });
    const gstRate = Number(body.gstRate || 0);
    if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
      return json(400, { message: "Invalid GST rate." });
    }
    const billItems = [];
    let subtotal = 0;
    for (const item of items) {
      const quantity = Number(item.quantity);
      const product = db.products.find((entry) => entry._id === item.productId);
      if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        return json(400, { message: "Invalid product or quantity." });
      }
      if (product.stock < quantity) {
        return json(400, { message: `Not enough stock for ${product.name}. Available: ${product.stock}` });
      }
      product.stock -= quantity;
      const total = product.sellingPrice * quantity;
      subtotal += total;
      billItems.push({
        product: product._id,
        name: product.name,
        quantity,
        unit: product.unit || "Piece",
        price: product.sellingPrice,
        costPrice: product.costPrice,
        total
      });
    }
    const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
    const bill = {
      _id: `b${Date.now()}`,
      invoiceNumber: `INV-${Date.now()}`,
      items: billItems,
      subtotal,
      gstRate,
      gstAmount,
      grandTotal: Number((subtotal + gstAmount).toFixed(2)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.bills.unshift(bill);
    saveDb(db);
    return json(201, { message: "Bill created successfully!", bill });
  }

  const pdfMatch = path.match(/^\/api\/bills\/([^/]+)\/pdf$/);
  if (pdfMatch && method === "GET") {
    const bill = db.bills.find((item) => item._id === pdfMatch[1]);
    if (!bill) return json(404, { message: "Invoice not found." });
    return new Response(makePdf(bill), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${bill.invoiceNumber}.pdf"`
      }
    });
  }

  if (path === "/api/suppliers" && method === "GET") {
    return json(200, db.suppliers.filter((item) => item.isActive !== false).sort((a, b) => a.name.localeCompare(b.name)));
  }

  if (path === "/api/suppliers" && method === "POST") {
    if (!String(body.name || "").trim()) return json(400, { message: "Supplier name is required." });
    const supplier = {
      _id: `s${Date.now()}`,
      name: body.name.trim(),
      contactPerson: body.contactPerson || "",
      phone: body.phone || "",
      email: body.email || "",
      address: body.address || "",
      gstin: body.gstin || "",
      notes: body.notes || "",
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.suppliers.push(supplier);
    saveDb(db);
    return json(201, supplier);
  }

  if (path === "/api/purchases" && method === "GET") {
    return json(200, db.purchases.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  }

  if (path === "/api/purchases" && method === "POST") {
    const supplier = db.suppliers.find((item) => item._id === body.supplier && item.isActive !== false);
    if (!supplier) return json(400, { message: "Select a valid supplier." });
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return json(400, { message: "Add at least one product." });
    const gstRate = Number(body.gstRate || 0);
    const normalized = [];
    let subtotal = 0;
    for (const item of items) {
      const quantity = Number(item.quantity);
      const costPrice = Number(item.costPrice);
      const product = db.products.find((entry) => entry._id === item.product);
      if (!product) return json(400, { message: "One of the selected products no longer exists." });
      if (!Number.isInteger(quantity) || quantity < 1) {
        return json(400, { message: "Purchase quantity must be a positive whole number." });
      }
      if (!Number.isFinite(costPrice) || costPrice < 0) {
        return json(400, { message: "Cost price must be zero or greater." });
      }
      const total = quantity * costPrice;
      subtotal += total;
      product.stock += quantity;
      product.costPrice = costPrice;
      normalized.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity,
        costPrice,
        total
      });
    }
    const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
    const purchase = {
      _id: `pur${Date.now()}`,
      purchaseNumber: `PUR-${Date.now()}`,
      supplier: { _id: supplier._id, name: supplier.name, phone: supplier.phone, email: supplier.email },
      supplierName: supplier.name,
      items: normalized,
      subtotal: Number(subtotal.toFixed(2)),
      gstRate,
      gstAmount,
      grandTotal: Number((subtotal + gstAmount).toFixed(2)),
      notes: body.notes || "",
      createdAt: new Date().toISOString()
    };
    db.purchases.unshift(purchase);
    saveDb(db);
    return json(201, { message: "Purchase saved and stock updated successfully.", purchase });
  }

  if (path === "/api/forecast/reports" && method === "GET") {
    const from = parsed.searchParams.get("from");
    const to = parsed.searchParams.get("to");
    let start;
    let end;
    if (from && to) {
      start = new Date(`${from}T00:00:00`);
      end = new Date(`${to}T00:00:00`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
        return json(400, { message: "Please provide valid date range." });
      }
      end.setDate(end.getDate() + 1);
    } else {
      end = new Date();
      start = new Date();
      start.setDate(start.getDate() - 30);
    }
    const bills = salesWindow(db.bills, start, end);
    const summary = summarize(bills);
    return json(200, {
      period: { from: start, to: new Date(end.getTime() - 1) },
      summary: {
        totalBills: bills.length,
        totalRevenue: Number(summary.totalRevenue.toFixed(2)),
        totalProfit: Number(summary.totalProfit.toFixed(2)),
        totalUnitsSold: summary.totalUnitsSold
      },
      dailySales: Object.values(summary.dailySales).sort((a, b) => a.date.localeCompare(b.date)),
      productSales: Object.values(summary.productSales).sort((a, b) => b.revenue - a.revenue),
      bills
    });
  }

  if (path === "/api/forecast" && method === "GET") {
    const { bills, summary } = forecastPayload(db);
    return json(200, {
      period: "Last 30 days",
      forecastPeriod: "Next 7 days",
      totalBills: bills.length,
      totalRevenue: Number(summary.totalRevenue.toFixed(2)),
      totalProfit: Number(summary.totalProfit.toFixed(2)),
      totalUnitsSold: summary.totalUnitsSold,
      forecast: {
        estimatedRevenue: Number(((summary.totalRevenue / 30) * 7).toFixed(2)),
        estimatedProfit: Number(((summary.totalProfit / 30) * 7).toFixed(2)),
        estimatedUnits: Number(((summary.totalUnitsSold / 30) * 7).toFixed(1))
      },
      bestSellingProducts: Object.values(summary.productSales)
        .sort((a, b) => b.quantitySold - a.quantitySold)
        .slice(0, 5)
    });
  }

  if (path === "/api/forecast/products" && method === "GET") {
    const { summary } = forecastPayload(db);
    const result = db.products.map((item) => {
      const sales = summary.productSales[item._id];
      const quantitySold = sales ? sales.quantitySold : 0;
      const dailyAverage = quantitySold / 30;
      return {
        _id: item._id,
        name: item.name,
        sku: item.sku,
        category: item.category,
        currentStock: item.stock,
        quantitySoldLast30Days: quantitySold,
        estimatedDemandNext7Days: Number((dailyAverage * 7).toFixed(1)),
        averageDailyDemand: Number(dailyAverage.toFixed(2))
      };
    });
    result.sort((a, b) => b.estimatedDemandNext7Days - a.estimatedDemandNext7Days);
    return json(200, result);
  }

  if (path === "/api/forecast/recommendations" && method === "GET") {
    const { summary } = forecastPayload(db);
    const recommendations = db.products
      .map((item) => {
        const sales = summary.productSales[item._id];
        const quantitySold = sales ? sales.quantitySold : 0;
        const dailyAverage = quantitySold / 30;
        const daysRemaining = dailyAverage > 0 ? item.stock / dailyAverage : null;
        const estimated7DayDemand = Math.ceil(dailyAverage * 7);
        let status = "Healthy";
        if (item.stock <= item.reorderLevel) status = "Reorder Now";
        else if (daysRemaining !== null && daysRemaining <= 7) status = "Low Stock Soon";
        return {
          _id: item._id,
          name: item.name,
          sku: item.sku,
          currentStock: item.stock,
          reorderLevel: item.reorderLevel,
          averageDailyDemand: Number(dailyAverage.toFixed(2)),
          estimated7DayDemand,
          daysRemaining: daysRemaining === null ? null : Number(daysRemaining.toFixed(1)),
          suggestedOrderQuantity: Math.max(0, Math.ceil(dailyAverage * 14 - item.stock)),
          status
        };
      })
      .filter((item) => item.status !== "Healthy");
    return json(200, recommendations);
  }

  return json(404, { message: "This demo does not include that action." });
}

if (window.STOCKLY_DEMO) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input?.url;
    if (typeof url === "string" && url.startsWith("http://localhost:5000/api")) {
      return handle(url, init);
    }
    return originalFetch(input, init);
  };

  localStorage.setItem("stocklyToken", TOKEN);
  loadDb();

  const showBanner = () => {
    if (document.getElementById("stockly-demo-banner")) return;
    const banner = document.createElement("div");
    banner.id = "stockly-demo-banner";
    banner.textContent = "Demo mode — sample shop data stays in this browser. Login, if needed: demo@stockly.app / demo123";
    banner.setAttribute(
      "style",
      "position:fixed;left:16px;right:16px;bottom:16px;z-index:10000;max-width:640px;margin:0 auto;background:#171d2d;color:#fff;padding:10px 14px;border-radius:12px;font:13px/1.4 Inter,Segoe UI,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)"
    );
    document.body.appendChild(banner);
  };

  if (document.body) showBanner();
  else document.addEventListener("DOMContentLoaded", showBanner);
}
