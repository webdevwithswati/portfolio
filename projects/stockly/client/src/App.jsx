import { useEffect, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, ChartNoAxesCombined,
  Settings, Search, Bell, Plus, AlertTriangle, IndianRupee,
  Boxes, RefreshCw, X, Trash2, Pencil, Printer, Minus,
  Receipt, History, Eye, ArrowLeft, LogOut, LockKeyhole,
  User, BrainCircuit, TrendingUp, TrendingDown, CalendarDays,
  Camera, FileSpreadsheet, Sun, Moon, Truck
} from "lucide-react";

import Auth from "./Auth";
import BarcodeScanner from "./BarcodeScanner";
import Reports from "./Reports";
import SupplierPurchase from "./SupplierPurchase";
import "./App.css";

const API = "http://localhost:5000/api/products";
const BILL_API = "http://localhost:5000/api/bills";
const AUTH_API = "http://localhost:5000/api/auth";
const FORECAST_API = "http://localhost:5000/api/forecast";

const emptyForm = {
  name: "",
  barcode: "",
  costPrice: "",
  sellingPrice: "",
  stock: "",
  unit: "Piece"
};

const money = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("stocklyToken")
  );

  const [loggedInUser, setLoggedInUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  const [products, setProducts] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activePage, setActivePage] = useState("Dashboard");
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("stocklyTheme") === "dark" ? "dark" : "light"
  );
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [searchTerm, setSearchTerm] = useState("");

  // AI Insights
  const [forecast, setForecast] = useState(null);
  const [forecastProducts, setForecastProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState("");

  // Billing
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);
  const [gstRate, setGstRate] = useState(0);
  const [billLoading, setBillLoading] = useState(false);
  const [lastBill, setLastBill] = useState(null);

  // Barcode Scanner
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [scannerTarget, setScannerTarget] = useState("billing");

  // Sales History
  const [billSearch, setBillSearch] = useState("");
  const [selectedBill, setSelectedBill] = useState(null);

  // Change Password
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({
    type: "",
    text: ""
  });

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("stocklyToken");
    localStorage.removeItem("stocklyUser");

    setToken(null);
    setLoggedInUser(null);
    setIsAuthenticated(false);
    setProducts([]);
    setBills([]);
    setCart([]);
    setLastBill(null);
    setSelectedBill(null);
    setForecast(null);
    setForecastProducts([]);
    setRecommendations([]);
    setActivePage("Dashboard");
    setShowForm(false);
    setShowBarcodeScanner(false);
    setScannerTarget("billing");

    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    });

    setPasswordMessage({ type: "", text: "" });
  };

  // Login
  const handleLogin = (newToken, user) => {
    localStorage.setItem("stocklyToken", newToken);
    localStorage.setItem("stocklyUser", JSON.stringify(user));
    setToken(newToken);
    setLoggedInUser(user);
  };

  // Persist selected appearance across refreshes and sessions
  useEffect(() => {
    localStorage.setItem("stocklyTheme", theme);
  }, [theme]);

  // Verify login session
  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setIsAuthenticated(false);
        setLoggedInUser(null);
        setAuthChecking(false);
        return;
      }

      try {
        const response = await fetch(`${AUTH_API}/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) {
          handleLogout();
          return;
        }

        const data = await response.json();
        setLoggedInUser(data.user);
        setIsAuthenticated(true);
      } catch (error) {
        console.error(error);
        handleLogout();
      } finally {
        setAuthChecking(false);
      }
    };

    verifySession();
  }, [token]);

  // Load products
  const loadProducts = async (showLoader = false) => {
    if (showLoader) setLoading(true);

    try {
      const response = await fetch(API, {
        cache: "no-store",
        headers: authHeaders
      });

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) throw new Error("Unable to load products.");

      setProducts(await response.json());
    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Load bills
  const loadBills = async () => {
    try {
      const response = await fetch(BILL_API, {
        cache: "no-store",
        headers: authHeaders
      });

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) throw new Error("Unable to load bills.");

      setBills(await response.json());
    } catch (error) {
      console.error(error);
    }
  };

  // Load AI forecast data
  const loadForecast = async () => {
    setForecastLoading(true);
    setForecastError("");

    try {
      const [
        summaryResponse,
        productsResponse,
        recommendationsResponse
      ] = await Promise.all([
        fetch(FORECAST_API, {
          headers: authHeaders,
          cache: "no-store"
        }),
        fetch(`${FORECAST_API}/products`, {
          headers: authHeaders,
          cache: "no-store"
        }),
        fetch(`${FORECAST_API}/recommendations`, {
          headers: authHeaders,
          cache: "no-store"
        })
      ]);

      if (
        summaryResponse.status === 401 ||
        productsResponse.status === 401 ||
        recommendationsResponse.status === 401
      ) {
        handleLogout();
        return;
      }

      const summaryData = await summaryResponse.json();
      const productsData = await productsResponse.json();
      const recommendationsData = await recommendationsResponse.json();

      if (!summaryResponse.ok) {
        throw new Error(summaryData.message || "Unable to load forecast.");
      }

      if (!productsResponse.ok) {
        throw new Error(
          productsData.message || "Unable to load product forecast."
        );
      }

      if (!recommendationsResponse.ok) {
        throw new Error(
          recommendationsData.message || "Unable to load recommendations."
        );
      }

      setForecast(summaryData);
      setForecastProducts(
        Array.isArray(productsData) ? productsData : []
      );
      setRecommendations(
        Array.isArray(recommendationsData)
          ? recommendationsData
          : []
      );
    } catch (error) {
      console.error(error);
      setForecastError(
        error.message || "Unable to load AI insights."
      );
    } finally {
      setForecastLoading(false);
    }
  };

  // Load data after successful login
  useEffect(() => {
    if (isAuthenticated && token) {
      loadProducts();
      loadBills();
    }
  }, [isAuthenticated, token]);

  // Load forecast when AI Insights page opens
  useEffect(() => {
    if (
      isAuthenticated &&
      token &&
      activePage === "AI Insights"
    ) {
      loadForecast();
    }
  }, [activePage, isAuthenticated, token]);

  // Change Password
  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordMessage({ type: "", text: "" });

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "New passwords do not match."
      });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordMessage({
        type: "error",
        text: "Password must be at least 6 characters."
      });
      return;
    }

    if (
      passwordForm.currentPassword === passwordForm.newPassword
    ) {
      setPasswordMessage({
        type: "error",
        text: "New password must be different from current password."
      });
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch(
        `${AUTH_API}/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders
          },
          body: JSON.stringify({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword
          })
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to change password."
        );
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setPasswordMessage({
        type: "success",
        text: "Password changed successfully!"
      });
    } catch (error) {
      setPasswordMessage({
        type: "error",
        text: error.message
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  // Add product form
  const openAddForm = () => {
    setEditingId(null);
    setFormData({ ...emptyForm });
    setShowForm(true);
  };

  // Edit product form
  const openEditForm = (product) => {
    setEditingId(product._id);

    setFormData({
      name: product.name || "",
      barcode: product.barcode || "",
      costPrice: product.costPrice ?? 0,
      sellingPrice: product.sellingPrice ?? "",
      stock: product.stock ?? "",
      unit: product.unit || "Piece"
    });

    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Open scanner for Add/Edit Product
  const openProductScanner = () => {
    setScannerTarget("product");
    setShowBarcodeScanner(true);
  };

  // Open scanner for Billing
  const openBillingScanner = () => {
    setScannerTarget("billing");
    setShowBarcodeScanner(true);
  };

  // Save scanned barcode in product form
  const handleProductBarcodeScan = (barcode) => {
    setFormData((previous) => ({
      ...previous,
      barcode: String(barcode).trim()
    }));
  };

  // Save product
  const handleSaveProduct = async (event) => {
    event.preventDefault();

    const existingProduct = products.find(
      (product) => product._id === editingId
    );

    const productData = {
      ...(existingProduct || {}),
      name: formData.name.trim(),
      sku: existingProduct?.sku || `SKU-${Date.now()}`,
      barcode: formData.barcode.trim(),
      category: existingProduct?.category || "General",
      unit: formData.unit,
      costPrice: Number(formData.costPrice),
      sellingPrice: Number(formData.sellingPrice),
      stock: Number(formData.stock),
      reorderLevel: existingProduct?.reorderLevel ?? 5
    };

    try {
      const response = await fetch(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders
          },
          body: JSON.stringify(productData)
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save product."
        );
      }

      const wasEditing = Boolean(editingId);

      setShowForm(false);
      setEditingId(null);
      setFormData({ ...emptyForm });

      await loadProducts();

      alert(
        wasEditing
          ? "Product updated successfully."
          : "Product added successfully."
      );
    } catch (error) {
      console.error(error);
      alert(`Unable to save product.\n${error.message}`);
    }
  };

  // Delete product
  const handleDeleteProduct = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this product?"
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE",
        headers: authHeaders
      });

      const result = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to delete product."
        );
      }

      await loadProducts();
      alert("Product deleted successfully.");
    } catch (error) {
      alert(error.message);
    }
  };

  // Add product to cart
  const addToCart = () => {
    const product = products.find(
      (item) => item._id === selectedProductId
    );

    if (!product) {
      alert("Please select a product.");
      return;
    }

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    const existingItem = cart.find(
      (item) => item.productId === product._id
    );

    const alreadyAdded = existingItem
      ? existingItem.quantity
      : 0;

    if (alreadyAdded + qty > Number(product.stock)) {
      alert(
        `Only ${product.stock} ${product.unit || "Piece"} available.`
      );
      return;
    }

    if (existingItem) {
      setCart((previous) =>
        previous.map((item) =>
          item.productId === product._id
            ? {
                ...item,
                quantity: item.quantity + qty
              }
            : item
        )
      );
    } else {
      setCart((previous) => [
        ...previous,
        {
          productId: product._id,
          name: product.name,
          price: Number(product.sellingPrice),
          unit: product.unit || "Piece",
          quantity: qty,
          availableStock: Number(product.stock)
        }
      ]);
    }

    setSelectedProductId("");
    setQuantity(1);
  };

  // Handle scanned barcode in Billing
  const handleBarcodeScan = (barcode) => {
    const scannedCode = String(barcode)
      .trim()
      .toLowerCase();

    const product = products.find((item) => {
      const productBarcode = String(item.barcode || "")
        .trim()
        .toLowerCase();

      const productSku = String(item.sku || "")
        .trim()
        .toLowerCase();

      return (
        productBarcode === scannedCode ||
        productSku === scannedCode
      );
    });

    if (!product) {
      alert(`Product not found for barcode: ${barcode}`);
      return;
    }

    if (Number(product.stock) <= 0) {
      alert(`${product.name} is out of stock.`);
      return;
    }

    const existingItem = cart.find(
      (item) => item.productId === product._id
    );

    const alreadyAdded = existingItem
      ? existingItem.quantity
      : 0;

    if (alreadyAdded + 1 > Number(product.stock)) {
      alert(
        `Only ${product.stock} ${product.unit || "Piece"} available.`
      );
      return;
    }

    if (existingItem) {
      setCart((previous) =>
        previous.map((item) =>
          item.productId === product._id
            ? {
                ...item,
                quantity: item.quantity + 1
              }
            : item
        )
      );
    } else {
      setCart((previous) => [
        ...previous,
        {
          productId: product._id,
          name: product.name,
          price: Number(product.sellingPrice),
          unit: product.unit || "Piece",
          quantity: 1,
          availableStock: Number(product.stock)
        }
      ]);
    }
  };

  // Update cart quantity
  const updateCartQuantity = (productId, newQuantity) => {
    const qty = Number(newQuantity);

    const item = cart.find(
      (product) => product.productId === productId
    );

    if (!item || !Number.isInteger(qty) || qty < 1) {
      return;
    }

    if (qty > item.availableStock) {
      alert(
        `Only ${item.availableStock} ${item.unit} available.`
      );
      return;
    }

    setCart((previous) =>
      previous.map((product) =>
        product.productId === productId
          ? { ...product, quantity: qty }
          : product
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart((previous) =>
      previous.filter(
        (item) => item.productId !== productId
      )
    );
  };

  // Bill calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const gstAmount =
    (subtotal * Number(gstRate || 0)) / 100;

  const grandTotal = subtotal + gstAmount;

  // Generate bill
  const generateBill = async () => {
    if (cart.length === 0) {
      alert("Please add products to the bill.");
      return;
    }

    setBillLoading(true);

    try {
      const response = await fetch(BILL_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity
          })),
          gstRate: Number(gstRate)
        })
      });

      const result = await response.json();

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to create bill."
        );
      }

      setLastBill(result.bill);
      setCart([]);
      setGstRate(0);
      setSelectedProductId("");
      setQuantity(1);

      await loadProducts();
      await loadBills();

      alert("Bill created successfully!");
    } catch (error) {
      alert(error.message);
      await loadProducts();
    } finally {
      setBillLoading(false);
    }
  };

  // Escape HTML
  const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);

  // Print invoice
  const printBill = (bill) => {
    if (!bill) return;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the invoice.");
      return;
    }

    const rows = (bill.items || [])
      .map((item) => `
        <tr>
          <td>${escapeHtml(item.name)}</td>
          <td>${item.quantity} ${escapeHtml(item.unit || "Piece")}</td>
          <td>₹${money(item.price)}</td>
          <td>₹${money(item.total)}</td>
        </tr>
      `)
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${escapeHtml(bill.invoiceNumber)}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #222;
          }
          h1 { margin-bottom: 5px; }
          .muted { color: #777; }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 30px;
          }
          th, td {
            padding: 12px;
            border-bottom: 1px solid #ddd;
            text-align: left;
          }
          th { background: #f4f5f8; }
          .totals {
            width: 280px;
            margin-left: auto;
            margin-top: 25px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 7px 0;
          }
          .grand {
            font-size: 20px;
            font-weight: bold;
            border-top: 1px solid #ddd;
            margin-top: 8px;
            padding-top: 12px;
          }
          .footer {
            margin-top: 50px;
            text-align: center;
            color: #777;
          }
          @media print {
            body { padding: 10px; }
          }
        </style>
      </head>
      <body>
        <h1>Stockly</h1>
        <p class="muted">Retail Invoice</p>
        <hr />

        <p>
          <b>Invoice:</b>
          ${escapeHtml(bill.invoiceNumber)}
        </p>

        <p>
          <b>Date:</b>
          ${new Date(bill.createdAt).toLocaleString("en-IN")}
        </p>

        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="totals">
          <div class="total-row">
            <span>Subtotal</span>
            <b>₹${money(bill.subtotal)}</b>
          </div>

          <div class="total-row">
            <span>GST (${bill.gstRate}%)</span>
            <b>₹${money(bill.gstAmount)}</b>
          </div>

          <div class="total-row grand">
            <span>Grand Total</span>
            <span>₹${money(bill.grandTotal)}</span>
          </div>
        </div>

        <div class="footer">
          Thank you for shopping with us!
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  };

  // Download invoice PDF
  const downloadBillPDF = async (bill) => {
    if (!bill?._id) return;

    try {
      const response = await fetch(
        `${BILL_API}/${bill._id}/pdf`,
        {
          headers: authHeaders
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "PDF download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${bill.invoiceNumber || "invoice"}.pdf`;

      document.body.appendChild(link);
      link.click();

      // Keep the temporary URL alive briefly so the browser can start the download.
      window.setTimeout(() => {
        link.remove();
        window.URL.revokeObjectURL(url);
      }, 1500);
    } catch (error) {
      alert(error.message || "Unable to download invoice PDF");
    }
  };

  // Inventory search
  const filteredProducts = products.filter((product) => {
    const search = searchTerm.toLowerCase();

    return (
      product.name?.toLowerCase().includes(search) ||
      product.sku?.toLowerCase().includes(search) ||
      product.barcode?.toLowerCase().includes(search) ||
      product.category?.toLowerCase().includes(search)
    );
  });

  // Sales history search
  const filteredBills = bills.filter((bill) => {
    const search = billSearch.toLowerCase();

    return (
      bill.invoiceNumber?.toLowerCase().includes(search) ||
      new Date(bill.createdAt)
        .toLocaleDateString("en-IN")
        .includes(search)
    );
  });

  const availableProducts = products.filter(
    (product) => Number(product.stock) > 0
  );

  // Dashboard calculations
  const totalProducts = products.length;

  const totalStock = products.reduce(
    (sum, product) =>
      sum + Number(product.stock || 0),
    0
  );

  const lowStockProducts = products.filter(
    (product) =>
      Number(product.stock) <= Number(product.reorderLevel)
  ).length;

  const totalValue = products.reduce(
    (sum, product) =>
      sum +
      Number(product.costPrice || 0) *
      Number(product.stock || 0),
    0
  );

  const totalSales = bills.reduce(
    (sum, bill) =>
      sum + Number(bill.grandTotal || 0),
    0
  );

  // Analytics calculations
  const today = new Date();

  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const monthStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  const getBillProfit = (bill) =>
    (bill.items || []).reduce((sum, item) => {
      const cost = Number(item.costPrice || 0);
      const selling = Number(item.price || 0);
      const qty = Number(item.quantity || 0);

      return sum + (selling - cost) * qty;
    }, 0);

  const todaysSales = bills
    .filter(
      (bill) => new Date(bill.createdAt) >= todayStart
    )
    .reduce(
      (sum, bill) =>
        sum + Number(bill.grandTotal || 0),
      0
    );

  const monthlySales = bills
    .filter(
      (bill) => new Date(bill.createdAt) >= monthStart
    )
    .reduce(
      (sum, bill) =>
        sum + Number(bill.grandTotal || 0),
      0
    );

  const totalProfit = bills.reduce(
    (sum, bill) => sum + getBillProfit(bill),
    0
  );

  // Best selling products
  const productSales = {};

  bills.forEach((bill) => {
    (bill.items || []).forEach((item) => {
      const name = item.name || "Unknown Product";

      if (!productSales[name]) {
        productSales[name] = {
          name,
          quantity: 0,
          revenue: 0,
          profit: 0
        };
      }

      const qty = Number(item.quantity || 0);
      const price = Number(item.price || 0);
      const cost = Number(item.costPrice || 0);

      productSales[name].quantity += qty;
      productSales[name].revenue += price * qty;
      productSales[name].profit +=
        (price - cost) * qty;
    });
  });

  const bestSellingProducts = Object.values(productSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // Last 7 days sales and profit
  const lastSevenDays = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date();

      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const dayBills = bills.filter((bill) => {
        const billDate = new Date(bill.createdAt);

        return billDate >= date && billDate < nextDate;
      });

      const sales = dayBills.reduce(
        (sum, bill) =>
          sum + Number(bill.grandTotal || 0),
        0
      );

      const profit = dayBills.reduce(
        (sum, bill) => sum + getBillProfit(bill),
        0
      );

      return {
        date,
        label: date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short"
        }),
        sales,
        profit,
        invoices: dayBills.length
      };
    }
  );

  const maxDailyValue = Math.max(
    ...lastSevenDays.map((day) =>
      Math.max(day.sales, day.profit)
    ),
    1
  );

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Inventory", icon: Package },
    { name: "Suppliers & Purchases", icon: Truck },
    { name: "Billing", icon: ShoppingCart },
    { name: "Sales History", icon: History },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "AI Insights", icon: BrainCircuit },
    { name: "Reports", icon: FileSpreadsheet }
  ];

  // Authentication loading
  if (authChecking) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <Boxes size={30} />
          <p>Checking your session...</p>
        </div>
      </div>
    );
  }

  // Login screen
  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <div className="app-container" data-theme={theme}>
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">
            <Boxes size={22} />
          </div>
          <span>
            Stockly
          </span>
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {navItems.map(({ name, icon: Icon }) => (
            <div
              key={name}
              className={`nav-item ${
                activePage === name ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(name);
                setSelectedBill(null);
              }}
              style={{ cursor: "pointer" }}
            >
              <Icon size={19} />
              <span>{name}</span>
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => {
              setActivePage("Settings");
              setPasswordMessage({
                type: "",
                text: ""
              });
            }}
            style={{ cursor: "pointer" }}
          >
            <Settings size={19} />
            <span>Settings</span>
          </div>

          <div className="sidebar-user">
            <div className="sidebar-user-info">
              <div className="user-avatar">
                {loggedInUser?.name
                  ?.charAt(0)
                  ?.toUpperCase() || "A"}
              </div>

              <div>
                <strong>
                  {loggedInUser?.name || "Admin"}
                </strong>
                <span>Administrator</span>
              </div>
            </div>

            <button
              className="nav-item logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>

          <p>STOCKLY · 1.0</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">WORKSPACE</p>
            <h1>{activePage}</h1>

            <p className="page-subtitle">
              {activePage === "Suppliers & Purchases"
                ? "Manage suppliers, record purchases and automatically update stock."
                : activePage === "Billing"
                ? "Create bills and manage customer purchases."
                : activePage === "Inventory"
                ? "Manage and keep track of your products."
                : activePage === "Sales History"
                ? "View, search and print your previous invoices."
                : activePage === "Analytics"
                ? "Track your sales and business performance."
                : activePage === "AI Insights"
                ? "Forecast demand and discover which products need restocking."
                : activePage === "Reports"
                ? "Review date-wise sales, profit and product performance."
                : activePage === "Settings"
                ? "Manage your account, appearance and security preferences."
                : "Here's what's happening with your inventory."}
            </p>
          </div>

          <div className="topbar-right">
            {activePage === "Inventory" && (
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(event) =>
                    setSearchTerm(event.target.value)
                  }
                />
              </div>
            )}

            {activePage === "Sales History" && (
              <div className="search-box">
                <Search size={17} />
                <input
                  placeholder="Search invoice..."
                  value={billSearch}
                  onChange={(event) =>
                    setBillSearch(event.target.value)
                  }
                />
              </div>
            )}

            <button className="icon-button" type="button">
              <Bell size={19} />
            </button>
          </div>
        </header>

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Products</span>
                  <div className="stat-icon blue">
                    <Package size={20} />
                  </div>
                </div>
                <h2>{totalProducts}</h2>
                <p>Products in your inventory</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Stock</span>
                  <div className="stat-icon purple">
                    <Boxes size={20} />
                  </div>
                </div>
                <h2>
                  {totalStock.toLocaleString("en-IN")}
                </h2>
                <p>Units currently available</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Low Stock Items</span>
                  <div className="stat-icon orange">
                    <AlertTriangle size={20} />
                  </div>
                </div>
                <h2>{lowStockProducts}</h2>
                <p>Items needing attention</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Inventory Value</span>
                  <div className="stat-icon green">
                    <IndianRupee size={20} />
                  </div>
                </div>
                <h2>
                  ₹{totalValue.toLocaleString("en-IN")}
                </h2>
                <p>Based on cost price</p>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Inventory Overview</h2>
                  <p>Manage and keep track of your products.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Inventory")}
                >
                  <Package size={17} />
                  View Inventory
                </button>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>SELLING PRICE</th>
                      <th>STOCK</th>
                      <th>UNIT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.slice(0, 5).map((product) => {
                      const isLow =
                        Number(product.stock) <=
                        Number(product.reorderLevel);

                      return (
                        <tr key={product._id}>
                          <td className="product-name">
                            {product.name}
                          </td>
                          <td>₹{product.sellingPrice}</td>
                          <td>{product.stock}</td>
                          <td>{product.unit || "Piece"}</td>
                          <td>
                            <span
                              className={`status ${
                                isLow ? "low" : "in-stock"
                              }`}
                            >
                              {isLow ? "Low Stock" : "In Stock"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}

                    {products.length === 0 && (
                      <tr>
                        <td colSpan="5" className="empty-state">
                          No products added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Smart Stock Insights</h2>
                  <p>
                    Check predicted demand and restocking suggestions.
                  </p>
                </div>
                <BrainCircuit size={22} color="#64748b" />
              </div>

              <button
                className="primary-button"
                style={{ marginTop: 18 }}
                onClick={() => setActivePage("AI Insights")}
              >
                <BrainCircuit size={17} />
                View AI Insights
              </button>
            </section>
          </>
        )}

        {/* INVENTORY */}
        {activePage === "Inventory" && (
          <section className="inventory-section">
            <div className="section-header">
              <div>
                <h2>Inventory</h2>
                <p>Manage and keep track of your products.</p>
              </div>

              <div className="section-actions">
                <button
                  className="secondary-button"
                  onClick={() => loadProducts(true)}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>

                <button
                  className="primary-button"
                  onClick={openAddForm}
                >
                  <Plus size={17} />
                  Add Product
                </button>
              </div>
            </div>

            {showForm && (
              <div className="product-form">
                <div className="form-heading">
                  <div>
                    <h3>
                      {editingId ? "Edit Product" : "Add New Product"}
                    </h3>
                    <p>Enter the product details below.</p>
                  </div>

                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => setShowForm(false)}
                  >
                    <X size={19} />
                  </button>
                </div>

                <form onSubmit={handleSaveProduct}>
                  <div className="form-grid">
                    <div className="form-field">
                      <label>Product Name</label>
                      <input
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="e.g. Basmati Rice"
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label>Barcode</label>
                      <div className="barcode-input-group">
                        <input
                          name="barcode"
                          value={formData.barcode}
                          onChange={handleChange}
                          placeholder="Enter or scan barcode"
                        />

                        <button
                          type="button"
                          className="secondary-button barcode-scan-button"
                          onClick={openProductScanner}
                        >
                          <Camera size={16} />
                          Scan
                        </button>
                      </div>
                    </div>

                    <div className="form-field">
                      <label>Cost Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="costPrice"
                        value={formData.costPrice}
                        onChange={handleChange}
                        placeholder="Enter buying price"
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label>Selling Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="sellingPrice"
                        value={formData.sellingPrice}
                        onChange={handleChange}
                        placeholder="Enter selling price"
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label>Stock Quantity</label>
                      <input
                        type="number"
                        min="0"
                        name="stock"
                        value={formData.stock}
                        onChange={handleChange}
                        placeholder="Enter quantity"
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label>Unit</label>
                      <select
                        name="unit"
                        value={formData.unit}
                        onChange={handleChange}
                        required
                      >
                        <option value="Piece">Piece</option>
                        <option value="Kg">Kg</option>
                        <option value="Gram">Gram</option>
                        <option value="Litre">Litre</option>
                        <option value="Ml">Ml</option>
                        <option value="Pack">Pack</option>
                        <option value="Box">Box</option>
                        <option value="Dozen">Dozen</option>
                        <option value="Bottle">Bottle</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-actions">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setShowForm(false)}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="primary-button"
                    >
                      {editingId ? "Save Changes" : "Add Product"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>SKU</th>
                    <th>BARCODE</th>
                    <th>CATEGORY</th>
                    <th>COST PRICE</th>
                    <th>SELLING PRICE</th>
                    <th>STOCK</th>
                    <th>UNIT</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="10" className="empty-state">
                        Loading products...
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="empty-state">
                        No products found.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const isLow =
                        Number(product.stock) <=
                        Number(product.reorderLevel);

                      return (
                        <tr key={product._id}>
                          <td className="product-name">
                            {product.name}
                          </td>
                          <td>{product.sku}</td>
                          <td>{product.barcode || "—"}</td>
                          <td>{product.category}</td>
                          <td>₹{product.costPrice}</td>
                          <td>₹{product.sellingPrice}</td>
                          <td>{product.stock}</td>
                          <td>{product.unit || "Piece"}</td>
                          <td>
                            <span
                              className={`status ${
                                isLow ? "low" : "in-stock"
                              }`}
                            >
                              {isLow ? "Low Stock" : "In Stock"}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              <button
                                className="edit-button"
                                title="Edit product"
                                onClick={() =>
                                  openEditForm(product)
                                }
                              >
                                <Pencil size={15} />
                              </button>

                              <button
                                className="delete-button"
                                title="Delete product"
                                onClick={() =>
                                  handleDeleteProduct(product._id)
                                }
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* BILLING */}
        {activePage === "Billing" && (
          <div style={{ display: "grid", gap: 22 }}>
            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>
                    <Receipt
                      size={20}
                      style={{
                        verticalAlign: "middle",
                        marginRight: 8
                      }}
                    />
                    Create New Bill
                  </h2>
                  <p>
                    Select a product or scan its barcode.
                  </p>
                </div>

                <div className="section-actions">
                  <button
                    className="secondary-button"
                    onClick={openBillingScanner}
                  >
                    <Camera size={16} />
                    Scan Barcode
                  </button>

                  <button
                    className="secondary-button"
                    onClick={() => {
                      loadProducts(true);
                      loadBills();
                    }}
                  >
                    <RefreshCw size={16} />
                    Refresh
                  </button>
                </div>
              </div>

              <div
                className="billing-product-controls"
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "minmax(180px, 1fr) 120px auto",
                  gap: 12,
                  alignItems: "end",
                  marginTop: 22
                }}
              >
                <div className="form-field">
                  <label>Select Product</label>

                  <select
                    value={selectedProductId}
                    onChange={(event) =>
                      setSelectedProductId(event.target.value)
                    }
                  >
                    <option value="">Choose a product</option>

                    {availableProducts.map((product) => (
                      <option
                        key={product._id}
                        value={product._id}
                      >
                        {product.name} - ₹{product.sellingPrice}
                        {" - Stock: "}
                        {product.stock}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(event.target.value)
                    }
                  />
                </div>

                <button
                  type="button"
                  className="primary-button"
                  onClick={addToCart}
                  disabled={!selectedProductId}
                  style={{
                    opacity: selectedProductId ? 1 : 0.6
                  }}
                >
                  <Plus size={17} />
                  Add
                </button>
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: "12px 14px",
                  background: "#f7f8fc",
                  borderRadius: 9,
                  color: "#667085",
                  fontSize: 12
                }}
              >
                Available products: {availableProducts.length}
                {" · "}
                Products with zero stock cannot be added.
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Current Bill</h2>
                  <p>{cart.length} product(s) added</p>
                </div>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>PRICE</th>
                      <th>QUANTITY</th>
                      <th>TOTAL</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>

                  <tbody>
                    {cart.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-state">
                          No products added. Select a product above.
                        </td>
                      </tr>
                    ) : (
                      cart.map((item) => (
                        <tr key={item.productId}>
                          <td className="product-name">
                            {item.name}
                          </td>

                          <td>
                            ₹{money(item.price)} / {item.unit}
                          </td>

                          <td>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8
                              }}
                            >
                              <button
                                className="secondary-button"
                                style={{ padding: "5px 8px" }}
                                onClick={() =>
                                  updateCartQuantity(
                                    item.productId,
                                    item.quantity - 1
                                  )
                                }
                              >
                                <Minus size={13} />
                              </button>

                              <input
                                type="number"
                                min="1"
                                max={item.availableStock}
                                value={item.quantity}
                                onChange={(event) =>
                                  updateCartQuantity(
                                    item.productId,
                                    event.target.value
                                  )
                                }
                                style={{
                                  width: 55,
                                  padding: 7,
                                  border: "1px solid #ddd",
                                  borderRadius: 6
                                }}
                              />

                              <button
                                className="secondary-button"
                                style={{ padding: "5px 8px" }}
                                onClick={() =>
                                  updateCartQuantity(
                                    item.productId,
                                    item.quantity + 1
                                  )
                                }
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                          </td>

                          <td>
                            ₹{money(item.price * item.quantity)}
                          </td>

                          <td>
                            <button
                              className="delete-button"
                              title="Remove product"
                              onClick={() =>
                                removeFromCart(item.productId)
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  maxWidth: 360,
                  marginLeft: "auto",
                  marginTop: 22,
                  padding: 18,
                  background: "#f8f9fc",
                  borderRadius: 10
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 13
                  }}
                >
                  <span>Subtotal</span>
                  <b>₹{money(subtotal)}</b>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 13
                  }}
                >
                  <label htmlFor="gst-rate">
                    GST Rate (%)
                  </label>

                  <input
                    id="gst-rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={gstRate}
                    onChange={(event) =>
                      setGstRate(event.target.value)
                    }
                    style={{
                      width: 85,
                      padding: 8,
                      border: "1px solid #ddd",
                      borderRadius: 6
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 13
                  }}
                >
                  <span>GST Amount</span>
                  <b>₹{money(gstAmount)}</b>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #ddd",
                    paddingTop: 14,
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 18
                  }}
                >
                  <b>Grand Total</b>
                  <b>₹{money(grandTotal)}</b>
                </div>

                <button
                  className="primary-button"
                  onClick={generateBill}
                  disabled={billLoading || cart.length === 0}
                  style={{
                    width: "100%",
                    justifyContent: "center",
                    marginTop: 18,
                    opacity:
                      billLoading || cart.length === 0
                        ? 0.6
                        : 1
                  }}
                >
                  <Receipt size={17} />
                  {billLoading
                    ? "Creating Bill..."
                    : "Generate Bill"}
                </button>
              </div>
            </section>

            {lastBill && (
              <section className="inventory-section">
                <div className="section-header">
                  <div>
                    <h2>Bill Created Successfully</h2>
                    <p>
                      Invoice: {lastBill.invoiceNumber}
                    </p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={() => printBill(lastBill)}
                  >
                    <Printer size={17} />
                    Print Invoice
                  </button>
                </div>

                <h3 style={{ marginTop: 12 }}>
                  Total: ₹{money(lastBill.grandTotal)}
                </h3>
              </section>
            )}
          </div>
        )}

        {/* SALES HISTORY */}
        {activePage === "Sales History" && (
          <section className="inventory-section">
            {!selectedBill ? (
              <>
                <div className="section-header">
                  <div>
                    <h2>
                      <History
                        size={20}
                        style={{
                          verticalAlign: "middle",
                          marginRight: 8
                        }}
                      />
                      Sales History
                    </h2>
                    <p>
                      All your previous invoices in one place.
                    </p>
                  </div>

                  <button
                    className="secondary-button"
                    onClick={loadBills}
                  >
                    <RefreshCw size={16} />
                    Refresh
                  </button>
                </div>

                <div
                  className="stats-grid"
                  style={{ marginTop: 22 }}
                >
                  <div className="stat-card">
                    <div className="stat-top">
                      <span>Total Invoices</span>
                      <div className="stat-icon blue">
                        <Receipt size={20} />
                      </div>
                    </div>
                    <h2>{bills.length}</h2>
                    <p>Invoices generated</p>
                  </div>

                  <div className="stat-card">
                    <div className="stat-top">
                      <span>Total Sales</span>
                      <div className="stat-icon green">
                        <IndianRupee size={20} />
                      </div>
                    </div>
                    <h2>₹{money(totalSales)}</h2>
                    <p>Total billed amount</p>
                  </div>
                </div>

                <div
                  className="table-container"
                  style={{ marginTop: 22 }}
                >
                  <table>
                    <thead>
                      <tr>
                        <th>INVOICE</th>
                        <th>DATE</th>
                        <th>ITEMS</th>
                        <th>SUBTOTAL</th>
                        <th>GST</th>
                        <th>GRAND TOTAL</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredBills.length === 0 ? (
                        <tr>
                          <td
                            colSpan="7"
                            className="empty-state"
                          >
                            {bills.length === 0
                              ? "No sales recorded yet."
                              : "No matching invoices found."}
                          </td>
                        </tr>
                      ) : (
                        filteredBills.map((bill) => (
                          <tr key={bill._id}>
                            <td className="product-name">
                              {bill.invoiceNumber}
                            </td>

                            <td>
                              {new Date(
                                bill.createdAt
                              ).toLocaleDateString("en-IN")}
                            </td>

                            <td>
                              {bill.items?.length || 0}
                            </td>

                            <td>₹{money(bill.subtotal)}</td>
                            <td>₹{money(bill.gstAmount)}</td>

                            <td>
                              <b>₹{money(bill.grandTotal)}</b>
                            </td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="edit-button"
                                  title="View invoice"
                                  onClick={() => setSelectedBill(bill)}
                                >
                                  <Eye size={15} />
                                </button>

                                <button
                                  className="secondary-button"
                                  title="Print invoice"
                                  onClick={() => printBill(bill)}
                                >
                                  <Printer size={15} />
                                  Print
                                </button>

                                <button
                                  className="primary-button"
                                  title="Download invoice PDF"
                                  onClick={() => downloadBillPDF(bill)}
                                >
                                  Download PDF
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <>
                <div className="section-header">
                  <div>
                    <h2>Invoice Details</h2>
                    <p>{selectedBill.invoiceNumber}</p>
                  </div>

                  <div className="section-actions">
                    <button
                      className="secondary-button"
                      onClick={() => setSelectedBill(null)}
                    >
                      <ArrowLeft size={16} />
                      Back
                    </button>

                    <button
                      className="primary-button"
                      onClick={() => printBill(selectedBill)}
                    >
                      <Printer size={17} />
                      Print Invoice
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() => downloadBillPDF(selectedBill)}
                    >
                      Download PDF
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 14,
                    marginTop: 24
                  }}
                >
                  <div className="stat-card">
                    <p>Invoice Number</p>
                    <h3 style={{ marginTop: 10 }}>
                      {selectedBill.invoiceNumber}
                    </h3>
                  </div>

                  <div className="stat-card">
                    <p>Invoice Date</p>
                    <h3 style={{ marginTop: 10 }}>
                      {new Date(
                        selectedBill.createdAt
                      ).toLocaleDateString("en-IN")}
                    </h3>
                  </div>

                  <div className="stat-card">
                    <p>Total Items</p>
                    <h3 style={{ marginTop: 10 }}>
                      {selectedBill.items?.length || 0}
                    </h3>
                  </div>
                </div>

                <h3
                  style={{
                    marginTop: 28,
                    marginBottom: 14
                  }}
                >
                  Purchased Products
                </h3>

                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>PRODUCT</th>
                        <th>PRICE</th>
                        <th>QUANTITY</th>
                        <th>TOTAL</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(selectedBill.items || []).map(
                        (item, index) => (
                          <tr key={item._id || index}>
                            <td className="product-name">
                              {item.name}
                            </td>
                            <td>₹{money(item.price)}</td>
                            <td>
                              {item.quantity} {item.unit || "Piece"}
                            </td>
                            <td>₹{money(item.total)}</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    maxWidth: 360,
                    marginLeft: "auto",
                    marginTop: 22,
                    padding: 20,
                    background: "#f8f9fc",
                    borderRadius: 10
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 13
                    }}
                  >
                    <span>Subtotal</span>
                    <b>₹{money(selectedBill.subtotal)}</b>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 13
                    }}
                  >
                    <span>
                      GST ({selectedBill.gstRate}%)
                    </span>
                    <b>₹{money(selectedBill.gstAmount)}</b>
                  </div>

                  <div
                    style={{
                      borderTop: "1px solid #ddd",
                      paddingTop: 14,
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 18
                    }}
                  >
                    <b>Grand Total</b>
                    <b>₹{money(selectedBill.grandTotal)}</b>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* ANALYTICS */}
        {activePage === "Analytics" && (
          <div style={{ display: "grid", gap: 22 }}>
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Sales</span>
                  <div className="stat-icon blue">
                    <IndianRupee size={20} />
                  </div>
                </div>
                <h2>₹{money(totalSales)}</h2>
                <p>All time sales</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Profit</span>
                  <div className="stat-icon green">
                    <ChartNoAxesCombined size={20} />
                  </div>
                </div>
                <h2>₹{money(totalProfit)}</h2>
                <p>Based on saved cost prices</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Today's Sales</span>
                  <div className="stat-icon purple">
                    <ShoppingCart size={20} />
                  </div>
                </div>
                <h2>₹{money(todaysSales)}</h2>
                <p>Sales generated today</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>This Month</span>
                  <div className="stat-icon orange">
                    <Receipt size={20} />
                  </div>
                </div>
                <h2>₹{money(monthlySales)}</h2>
                <p>Sales this month</p>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Sales vs Profit</h2>
                  <p>
                    Daily comparison for the last 7 days.
                  </p>
                </div>
                <ChartNoAxesCombined
                  size={22}
                  color="#64748b"
                />
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 22,
                  flexWrap: "wrap",
                  marginTop: 20,
                  fontSize: 13
                }}
              >
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7
                  }}
                >
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: 3,
                      background: "#6366f1"
                    }}
                  />
                  Sales
                </span>

                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7
                  }}
                >
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: 3,
                      background: "#10b981"
                    }}
                  />
                  Profit
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(7, minmax(0, 1fr))",
                  gap: 12,
                  marginTop: 25,
                  overflowX: "auto"
                }}
              >
                {lastSevenDays.map((day, index) => (
                  <div
                    key={index}
                    style={{
                      minWidth: 65,
                      textAlign: "center",
                      background: "#f8f9fc",
                      borderRadius: 10,
                      padding: "12px 5px"
                    }}
                  >
                    <div
                      style={{
                        height: 170,
                        display: "flex",
                        alignItems: "end",
                        justifyContent: "center",
                        gap: 5,
                        borderBottom: "1px solid #dfe3eb"
                      }}
                    >
                      <div
                        title={`Sales: ₹${money(day.sales)}`}
                        style={{
                          width: "35%",
                          maxWidth: 24,
                          height: `${
                            Math.max(
                              (day.sales / maxDailyValue) * 145,
                              day.sales > 0 ? 4 : 0
                            )
                          }px`,
                          background: "#6366f1",
                          borderRadius: "5px 5px 0 0"
                        }}
                      />

                      <div
                        title={`Profit: ₹${money(day.profit)}`}
                        style={{
                          width: "35%",
                          maxWidth: 24,
                          height: `${
                            Math.max(
                              (Math.max(day.profit, 0) /
                                maxDailyValue) *
                                145,
                              day.profit > 0 ? 4 : 0
                            )
                          }px`,
                          background: "#10b981",
                          borderRadius: "5px 5px 0 0"
                        }}
                      />
                    </div>

                    <p
                      style={{
                        fontSize: 11,
                        color: "#64748b",
                        marginTop: 9
                      }}
                    >
                      {day.label}
                    </p>

                    <p
                      style={{
                        fontSize: 10,
                        color: "#6366f1",
                        marginTop: 5
                      }}
                    >
                      ₹{money(day.sales)}
                    </p>

                    <p
                      style={{
                        fontSize: 10,
                        color: "#059669",
                        marginTop: 3
                      }}
                    >
                      ₹{money(day.profit)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Best Selling Products</h2>
                  <p>
                    Top products by quantity sold and revenue.
                  </p>
                </div>
                <Package size={21} color="#64748b" />
              </div>

              <div
                className="table-container"
                style={{ marginTop: 20 }}
              >
                <table>
                  <thead>
                    <tr>
                      <th>RANK</th>
                      <th>PRODUCT</th>
                      <th>QUANTITY SOLD</th>
                      <th>TOTAL REVENUE</th>
                      <th>PROFIT</th>
                    </tr>
                  </thead>

                  <tbody>
                    {bestSellingProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="empty-state"
                        >
                          No sales data available yet.
                        </td>
                      </tr>
                    ) : (
                      bestSellingProducts.map(
                        (product, index) => (
                          <tr key={product.name}>
                            <td><b>#{index + 1}</b></td>
                            <td className="product-name">
                              {product.name}
                            </td>
                            <td>{product.quantity}</td>
                            <td>
                              <b>₹{money(product.revenue)}</b>
                            </td>
                            <td
                              style={{
                                color:
                                  product.profit >= 0
                                    ? "#059669"
                                    : "#dc2626"
                              }}
                            >
                              ₹{money(product.profit)}
                            </td>
                          </tr>
                        )
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Date-wise Sales</h2>
                  <p>
                    Daily sales, profit and invoice details for the last 7 days.
                  </p>
                </div>
                <History size={21} color="#64748b" />
              </div>

              <div
                className="table-container"
                style={{ marginTop: 20 }}
              >
                <table>
                  <thead>
                    <tr>
                      <th>DATE</th>
                      <th>INVOICES</th>
                      <th>TOTAL SALES</th>
                      <th>PROFIT</th>
                    </tr>
                  </thead>

                  <tbody>
                    {lastSevenDays.map((day, index) => (
                      <tr key={index}>
                        <td className="product-name">
                          {day.date.toLocaleDateString("en-IN", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                            year: "numeric"
                          })}
                        </td>
                        <td>{day.invoices}</td>
                        <td>
                          <b>₹{money(day.sales)}</b>
                        </td>
                        <td
                          style={{
                            color:
                              day.profit >= 0
                                ? "#059669"
                                : "#dc2626"
                          }}
                        >
                          ₹{money(day.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Sales Information</h2>
                  <p>Your overall billing performance.</p>
                </div>
              </div>

              <div
                className="stats-grid"
                style={{ marginTop: 20 }}
              >
                <div className="stat-card">
                  <span>Total Invoices</span>
                  <h2 style={{ marginTop: 12 }}>
                    {bills.length}
                  </h2>
                </div>

                <div className="stat-card">
                  <span>Average Bill Value</span>
                  <h2 style={{ marginTop: 12 }}>
                    ₹{money(
                      bills.length
                        ? totalSales / bills.length
                        : 0
                    )}
                  </h2>
                </div>
              </div>

              <button
                className="primary-button"
                style={{ marginTop: 22 }}
                onClick={() =>
                  setActivePage("Sales History")
                }
              >
                <History size={17} />
                View Sales History
              </button>
            </section>

            <p style={{ color: "#777", fontSize: 12 }}>
              Note: Profit for older bills may be incomplete because their
              cost prices were not saved. New bills will include cost prices.
            </p>
          </div>
        )}

        {/* AI INSIGHTS */}
        {activePage === "AI Insights" && (
          <div style={{ display: "grid", gap: 22 }}>
            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>
                    <BrainCircuit
                      size={21}
                      style={{
                        verticalAlign: "middle",
                        marginRight: 8
                      }}
                    />
                    Smart Forecast Overview
                  </h2>

                  <p>
                    Estimates based on your recent sales and inventory data.
                  </p>
                </div>

                <button
                  className="secondary-button"
                  onClick={loadForecast}
                  disabled={forecastLoading}
                >
                  <RefreshCw
                    size={16}
                    style={{
                      animation: forecastLoading
                        ? "spin 1s linear infinite"
                        : "none"
                    }}
                  />
                  {forecastLoading ? "Loading..." : "Refresh"}
                </button>
              </div>

              {forecastError && (
                <div
                  style={{
                    marginTop: 20,
                    padding: 14,
                    background: "#fef2f2",
                    color: "#b91c1c",
                    borderRadius: 8,
                    fontSize: 13
                  }}
                >
                  {forecastError}

                  <button
                    className="secondary-button"
                    style={{ marginLeft: 12 }}
                    onClick={loadForecast}
                  >
                    Try Again
                  </button>
                </div>
              )}

              {forecastLoading && !forecast ? (
                <p style={{ padding: 25, color: "#64748b" }}>
                  Analysing your sales and inventory...
                </p>
              ) : forecast ? (
                <>
                  <div
                    className="stats-grid"
                    style={{ marginTop: 24 }}
                  >
                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Estimated Revenue</span>
                        <div className="stat-icon blue">
                          <IndianRupee size={20} />
                        </div>
                      </div>
                      <h2>
                        ₹{money(
                          forecast.forecast?.estimatedRevenue
                        )}
                      </h2>
                      <p>Expected over next 7 days</p>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Estimated Profit</span>
                        <div className="stat-icon green">
                          <TrendingUp size={20} />
                        </div>
                      </div>
                      <h2>
                        ₹{money(
                          forecast.forecast?.estimatedProfit
                        )}
                      </h2>
                      <p>Expected over next 7 days</p>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Expected Units</span>
                        <div className="stat-icon purple">
                          <Boxes size={20} />
                        </div>
                      </div>
                      <h2>
                        {Number(
                          forecast.forecast?.estimatedUnits || 0
                        ).toLocaleString("en-IN")}
                      </h2>
                      <p>Estimated units to be sold</p>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Sales Analysed</span>
                        <div className="stat-icon orange">
                          <Receipt size={20} />
                        </div>
                      </div>
                      <h2>{forecast.totalBills || 0}</h2>
                      <p>Invoices in last 30 days</p>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 20,
                      padding: 15,
                      background: "#f8f9fc",
                      borderRadius: 9,
                      color: "#64748b",
                      fontSize: 12
                    }}
                  >
                    <CalendarDays
                      size={15}
                      style={{
                        verticalAlign: "middle",
                        marginRight: 7
                      }}
                    />
                    Forecast period:{" "}
                    {forecast.forecastPeriod || "Next 7 days"}
                    {" · "}
                    Based on the last 30 days of sales data.
                  </div>
                </>
              ) : (
                <p style={{ padding: 25, color: "#64748b" }}>
                  No forecast data available yet.
                </p>
              )}
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Stock Reorder Recommendations</h2>
                  <p>
                    Products that may need restocking based on estimated demand.
                  </p>
                </div>
                <AlertTriangle size={22} color="#d97706" />
              </div>

              <div
                className="table-container"
                style={{ marginTop: 20 }}
              >
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>CURRENT STOCK</th>
                      <th>DAILY DEMAND</th>
                      <th>7-DAY DEMAND</th>
                      <th>DAYS LEFT</th>
                      <th>SUGGESTED ORDER</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {forecastLoading &&
                    recommendations.length === 0 ? (
                      <tr>
                        <td
                          colSpan="7"
                          className="empty-state"
                        >
                          Loading recommendations...
                        </td>
                      </tr>
                    ) : recommendations.length === 0 ? (
                      <tr>
                        <td
                          colSpan="7"
                          className="empty-state"
                        >
                          No reorder recommendations. Your stock levels look healthy.
                        </td>
                      </tr>
                    ) : (
                      recommendations.map((item) => {
                        const stock = Number(
                          item.currentStock ?? item.stock ?? 0
                        );

                        const days = Number(
                          item.daysRemaining ?? 0
                        );

                        const status =
                          item.status || "Healthy";

                        return (
                          <tr key={item._id}>
                            <td className="product-name">
                              {item.name}
                            </td>
                            <td>{stock}</td>
                            <td>
                              {Number(
                                item.averageDailyDemand || 0
                              ).toFixed(2)}
                            </td>
                            <td>
                              {Number(
                                item.estimated7DayDemand || 0
                              ).toFixed(1)}
                            </td>
                            <td>
                              {Number.isFinite(days)
                                ? days.toFixed(1)
                                : "—"}
                            </td>
                            <td>
                              <b>
                                {Number(
                                  item.suggestedOrderQuantity || 0
                                )}
                              </b>
                            </td>
                            <td>
                              <span
                                className={`status ${
                                  status === "Reorder Now"
                                    ? "low"
                                    : "in-stock"
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Product Demand Forecast</h2>
                  <p>
                    Estimated demand for each product over the next 7 days.
                  </p>
                </div>
                <TrendingUp size={22} color="#64748b" />
              </div>

              <div
                className="table-container"
                style={{ marginTop: 20 }}
              >
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>SKU</th>
                      <th>CURRENT STOCK</th>
                      <th>DAILY AVERAGE</th>
                      <th>ESTIMATED 7-DAY DEMAND</th>
                    </tr>
                  </thead>

                  <tbody>
                    {forecastLoading &&
                    forecastProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="empty-state"
                        >
                          Loading product forecasts...
                        </td>
                      </tr>
                    ) : forecastProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="empty-state"
                        >
                          No product forecast available yet.
                        </td>
                      </tr>
                    ) : (
                      forecastProducts.map((item) => (
                        <tr key={item._id}>
                          <td className="product-name">
                            {item.name}
                          </td>
                          <td>{item.sku || "—"}</td>
                          <td>
                            {Number(
                              item.currentStock ?? item.stock ?? 0
                            )}
                          </td>
                          <td>
                            {Number(
                              item.averageDailyDemand || 0
                            ).toFixed(2)}
                          </td>
                          <td>
                            <b>
                              {Number(
                                item.estimatedDemandNext7Days || 0
                              ).toFixed(1)}
                            </b>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Best Selling Products</h2>
                  <p>
                    Top products based on sales from the last 30 days.
                  </p>
                </div>
                <TrendingDown size={22} color="#64748b" />
              </div>

              <div
                className="table-container"
                style={{ marginTop: 20 }}
              >
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT</th>
                      <th>QUANTITY SOLD</th>
                      <th>REVENUE</th>
                      <th>PROFIT</th>
                    </tr>
                  </thead>

                  <tbody>
                    {(forecast?.bestSellingProducts || []).length === 0 ? (
                      <tr>
                        <td
                          colSpan="4"
                          className="empty-state"
                        >
                          No sales data available yet.
                        </td>
                      </tr>
                    ) : (
                      forecast.bestSellingProducts.map(
                        (item, index) => (
                          <tr
                            key={
                              item.productId ||
                              item.name ||
                              index
                            }
                          >
                            <td className="product-name">
                              {item.name}
                            </td>
                            <td>{item.quantitySold || 0}</td>
                            <td>₹{money(item.revenue)}</td>
                            <td>₹{money(item.profit)}</td>
                          </tr>
                        )
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <p style={{ color: "#777", fontSize: 12 }}>
              Note: These are data-based estimates calculated from recent sales
              history. They are recommendations, not guaranteed future sales.
            </p>
          </div>
        )}

        {/* SUPPLIERS & PURCHASES */}
        {activePage === "Suppliers & Purchases" && (
          <SupplierPurchase
            token={token}
            onUnauthorized={handleLogout}
            onStockChanged={() => loadProducts(true)}
          />
        )}

        {/* REPORTS */}
        {activePage === "Reports" && (
          <Reports token={token} onUnauthorized={handleLogout} />
        )}

        {/* SETTINGS */}
        {activePage === "Settings" && (
          <div style={{ display: "grid", gap: 22 }}>
            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Appearance</h2>
                  <p>Choose how Stockly looks on this device.</p>
                </div>
                {theme === "dark" ? <Moon size={22} /> : <Sun size={22} />}
              </div>
              <div className="theme-options" role="group" aria-label="Choose theme">
                <button
                  type="button"
                  className={`theme-option ${theme === "light" ? "selected" : ""}`}
                  aria-pressed={theme === "light"}
                  onClick={() => setTheme("light")}
                >
                  <Sun size={19} />
                  <span><strong>Light</strong><small>Bright interface</small></span>
                </button>
                <button
                  type="button"
                  className={`theme-option ${theme === "dark" ? "selected" : ""}`}
                  aria-pressed={theme === "dark"}
                  onClick={() => setTheme("dark")}
                >
                  <Moon size={19} />
                  <span><strong>Dark</strong><small>Low-light interface</small></span>
                </button>
              </div>
              <p className="theme-note">Your appearance preference is saved automatically.</p>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>Account Settings</h2>
                  <p>Manage your administrator account.</p>
                </div>
                <User size={22} color="#64748b" />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 15,
                  marginTop: 24,
                  padding: 18,
                  background: "#f8f9fc",
                  borderRadius: 10
                }}
              >
                <div
                  className="user-avatar"
                  style={{
                    width: 48,
                    height: 48,
                    fontSize: 20
                  }}
                >
                  {loggedInUser?.name
                    ?.charAt(0)
                    ?.toUpperCase() || "A"}
                </div>

                <div>
                  <h3>{loggedInUser?.name || "Admin"}</h3>
                  <p
                    style={{
                      color: "#777",
                      marginTop: 5
                    }}
                  >
                    {loggedInUser?.email}
                  </p>

                  <span
                    className="status in-stock"
                    style={{
                      display: "inline-block",
                      marginTop: 8
                    }}
                  >
                    Administrator
                  </span>
                </div>
              </div>
            </section>

            <section className="inventory-section">
              <div className="section-header">
                <div>
                  <h2>
                    <LockKeyhole
                      size={20}
                      style={{
                        verticalAlign: "middle",
                        marginRight: 8
                      }}
                    />
                    Change Password
                  </h2>
                  <p>
                    Update your account password to keep it secure.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleChangePassword}
                style={{
                  maxWidth: 500,
                  marginTop: 24
                }}
              >
                <div
                  className="form-field"
                  style={{ marginBottom: 18 }}
                >
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        currentPassword: event.target.value
                      }))
                    }
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <div
                  className="form-field"
                  style={{ marginBottom: 18 }}
                >
                  <label>New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        newPassword: event.target.value
                      }))
                    }
                    placeholder="Enter new password"
                    minLength={6}
                    autoComplete="new-password"
                    required
                  />
                </div>

                <div
                  className="form-field"
                  style={{ marginBottom: 20 }}
                >
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(event) =>
                      setPasswordForm((previous) => ({
                        ...previous,
                        confirmPassword: event.target.value
                      }))
                    }
                    placeholder="Confirm new password"
                    minLength={6}
                    autoComplete="new-password"
                    required
                  />
                </div>

                {passwordMessage.text && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 8,
                      marginBottom: 18,
                      fontSize: 13,
                      background:
                        passwordMessage.type === "success"
                          ? "#ecfdf3"
                          : "#fef2f2",
                      color:
                        passwordMessage.type === "success"
                          ? "#15803d"
                          : "#dc2626"
                    }}
                  >
                    {passwordMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={passwordLoading}
                  style={{
                    opacity: passwordLoading ? 0.6 : 1
                  }}
                >
                  <LockKeyhole size={16} />
                  {passwordLoading
                    ? "Updating..."
                    : "Update Password"}
                </button>
              </form>
            </section>
          </div>
        )}

        {/* SHARED BARCODE SCANNER */}
        {showBarcodeScanner && (
          <BarcodeScanner
            onScan={(barcode) => {
              if (scannerTarget === "product") {
                handleProductBarcodeScan(barcode);
              } else {
                handleBarcodeScan(barcode);
              }
            }}
            onClose={() => setShowBarcodeScanner(false)}
          />
        )}
      </main>
    </div>
  );
}

export default App;