
import { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  RefreshCw,
  IndianRupee,
  Receipt,
  TrendingUp,
  Package
} from "lucide-react";

const FORECAST_API = "http://localhost:5000/api/forecast";

const money = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

// Local date in YYYY-MM-DD format (avoids UTC date shifts)
const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDefaultFrom = () => {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  return localDate(date);
};

const csvCell = (value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function Reports({ token, onUnauthorized }) {
  const [from, setFrom] = useState(getDefaultFrom);
  const [to, setTo] = useState(() => localDate(new Date()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReports = async () => {
    if (!from || !to) {
      setError("Please select both dates.");
      return;
    }

    if (from > to) {
      setError("From date cannot be after To date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ from, to });

      const response = await fetch(
        `${FORECAST_API}/reports?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
          cache: "no-store"
        }
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load sales report."
        );
      }

      setReport(data);
    } catch (err) {
      setError(err.message || "Unable to load report.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const exportCSV = () => {
    if (!report) return;

    const rows = [];

    rows.push(["STOCKLY - SALES REPORT"]);
    rows.push(["From", from, "To", to]);
    rows.push([]);

    rows.push(["SUMMARY"]);
    rows.push(["Total Bills", report.summary?.totalBills || 0]);
    rows.push(["Total Revenue", report.summary?.totalRevenue || 0]);
    rows.push(["Total Profit", report.summary?.totalProfit || 0]);
    rows.push(["Units Sold", report.summary?.totalUnitsSold || 0]);
    rows.push([]);

    rows.push([
      "DAILY SALES",
      "BILLS",
      "REVENUE",
      "PROFIT",
      "UNITS SOLD"
    ]);

    (report.dailySales || []).forEach((day) => {
      rows.push([
        day.date,
        day.bills,
        day.revenue,
        day.profit,
        day.unitsSold
      ]);
    });

    rows.push([]);
    rows.push([
      "PRODUCT SALES",
      "QUANTITY SOLD",
      "REVENUE",
      "PROFIT"
    ]);

    (report.productSales || []).forEach((product) => {
      rows.push([
        product.name,
        product.quantitySold,
        product.revenue,
        product.profit
      ]);
    });

    rows.push([]);
    rows.push([
      "INVOICE",
      "DATE",
      "ITEMS",
      "SUBTOTAL",
      "GST",
      "GRAND TOTAL"
    ]);

    (report.bills || []).forEach((bill) => {
      rows.push([
        bill.invoiceNumber,
        bill.createdAt
          ? new Date(bill.createdAt).toLocaleString("en-IN")
          : "",
        bill.items?.length || 0,
        bill.subtotal,
        bill.gstAmount,
        bill.grandTotal
      ]);
    });

    const csv = rows
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Stockly-Sales-Report-${from}-to-${to}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const summary = report?.summary || {};

  return (
    <div style={{ display: "grid", gap: 22 }}>
      <section className="inventory-section">
        <div className="section-header">
          <div>
            <h2>
              <FileSpreadsheet
                size={21}
                style={{
                  verticalAlign: "middle",
                  marginRight: 8
                }}
              />
              Sales Reports
            </h2>
            <p>
              View sales, profit and product performance for any date range.
            </p>
          </div>

          <button
            className="secondary-button"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              style={{
                animation: loading
                  ? "spin 1s linear infinite"
                  : "none"
              }}
            />
            Refresh
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 14,
            flexWrap: "wrap",
            alignItems: "end",
            marginTop: 24
          }}
        >
          <div className="form-field">
            <label>From Date</label>
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label>To Date</label>
            <input
              type="date"
              value={to}
              min={from || undefined}
              max={localDate(new Date())}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>

          <button
            className="primary-button"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {loading ? "Loading..." : "Apply Filter"}
          </button>

          <button
            className="secondary-button"
            onClick={exportCSV}
            disabled={!report || loading}
          >
            <FileSpreadsheet size={16} />
            Export CSV
          </button>
        </div>

        {error && (
          <div
            style={{
              marginTop: 18,
              padding: 13,
              borderRadius: 8,
              background: "#fef2f2",
              color: "#b91c1c",
              fontSize: 13
            }}
          >
            {error}
          </div>
        )}
      </section>

      {loading && !report ? (
        <section className="inventory-section">
          <p style={{ color: "#64748b" }}>
            Generating your sales report...
          </p>
        </section>
      ) : report ? (
        <>
          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-top">
                <span>Total Revenue</span>
                <div className="stat-icon blue">
                  <IndianRupee size={20} />
                </div>
              </div>
              <h2>₹{money(summary.totalRevenue)}</h2>
              <p>Revenue in selected period</p>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Profit</span>
                <div className="stat-icon green">
                  <TrendingUp size={20} />
                </div>
              </div>
              <h2>₹{money(summary.totalProfit)}</h2>
              <p>Based on saved cost prices</p>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Bills</span>
                <div className="stat-icon purple">
                  <Receipt size={20} />
                </div>
              </div>
              <h2>{summary.totalBills || 0}</h2>
              <p>Invoices generated</p>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Units Sold</span>
                <div className="stat-icon orange">
                  <Package size={20} />
                </div>
              </div>
              <h2>
                {Number(
                  summary.totalUnitsSold || 0
                ).toLocaleString("en-IN")}
              </h2>
              <p>Total quantity sold</p>
            </div>
          </section>

          <section className="inventory-section">
            <div className="section-header">
              <div>
                <h2>Date-wise Sales</h2>
                <p>Daily revenue, profit and invoice count.</p>
              </div>
            </div>

            <div className="table-container" style={{ marginTop: 20 }}>
              <table>
                <thead>
                  <tr>
                    <th>DATE</th>
                    <th>BILLS</th>
                    <th>UNITS SOLD</th>
                    <th>REVENUE</th>
                    <th>PROFIT</th>
                  </tr>
                </thead>

                <tbody>
                  {(report.dailySales || []).length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        No sales found for this date range.
                      </td>
                    </tr>
                  ) : (
                    report.dailySales.map((day) => (
                      <tr key={day.date}>
                        <td className="product-name">
                          {new Date(
                            `${day.date}T00:00:00`
                          ).toLocaleDateString("en-IN")}
                        </td>
                        <td>{day.bills}</td>
                        <td>{day.unitsSold}</td>
                        <td>
                          <b>₹{money(day.revenue)}</b>
                        </td>
                        <td style={{
                          color: day.profit >= 0 ? "#059669" : "#dc2626"
                        }}>
                          ₹{money(day.profit)}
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
                <h2>Product-wise Sales</h2>
                <p>Best-performing products in the selected period.</p>
              </div>
            </div>

            <div className="table-container" style={{ marginTop: 20 }}>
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
                  {(report.productSales || []).length === 0 ? (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        No product sales found.
                      </td>
                    </tr>
                  ) : (
                    report.productSales.map((product, index) => (
                      <tr key={`${product.name}-${index}`}>
                        <td className="product-name">
                          {product.name}
                        </td>
                        <td>{product.quantitySold}</td>
                        <td>₹{money(product.revenue)}</td>
                        <td style={{
                          color: product.profit >= 0 ? "#059669" : "#dc2626"
                        }}>
                          ₹{money(product.profit)}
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
                <h2>Invoice Details</h2>
                <p>All invoices generated during this period.</p>
              </div>
            </div>

            <div className="table-container" style={{ marginTop: 20 }}>
              <table>
                <thead>
                  <tr>
                    <th>INVOICE</th>
                    <th>DATE</th>
                    <th>ITEMS</th>
                    <th>SUBTOTAL</th>
                    <th>GST</th>
                    <th>GRAND TOTAL</th>
                  </tr>
                </thead>

                <tbody>
                  {(report.bills || []).length === 0 ? (
                    <tr>
                      <td colSpan="6" className="empty-state">
                        No invoices found.
                      </td>
                    </tr>
                  ) : (
                    report.bills.map((bill) => (
                      <tr key={bill._id}>
                        <td className="product-name">
                          {bill.invoiceNumber}
                        </td>
                        <td>
                          {new Date(bill.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td>{bill.items?.length || 0}</td>
                        <td>₹{money(bill.subtotal)}</td>
                        <td>₹{money(bill.gstAmount)}</td>
                        <td>
                          <b>₹{money(bill.grandTotal)}</b>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
