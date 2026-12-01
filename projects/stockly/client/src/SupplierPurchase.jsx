import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Truck, ShoppingCart, Search, X, Save } from "lucide-react";

const API = "http://localhost:5000/api";
const money = (value) => Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inputStyle = { width: "100%", padding: "11px 12px", border: "1px solid #dbe1ea", borderRadius: 8, background: "var(--input-bg, #fff)", color: "inherit" };
const buttonStyle = { border: 0, borderRadius: 8, padding: "10px 14px", background: "#5969e9", color: "#fff", display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600 };

export default function SupplierPurchase({ token, onUnauthorized, onStockChanged }) {
  const [tab, setTab] = useState("purchases");
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [supplierForm, setSupplierForm] = useState({ name: "", contactPerson: "", phone: "", email: "", address: "", gstin: "", notes: "" });
  const [purchaseForm, setPurchaseForm] = useState({ supplier: "", gstRate: 0, notes: "", items: [{ product: "", quantity: 1, costPrice: "" }] });
  const [saving, setSaving] = useState(false);

  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const request = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
    if (response.status === 401) { onUnauthorized?.(); throw new Error("Session expired. Please login again."); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
  };

  const loadAll = async () => {
    setLoading(true); setError("");
    try {
      const [supplierData, productData, purchaseData] = await Promise.all([
        request("/suppliers"), request("/products"), request("/purchases")
      ]);
      setSuppliers(supplierData); setProducts(productData); setPurchases(purchaseData);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadAll(); }, []);

  const filteredSuppliers = useMemo(() => suppliers.filter((s) => `${s.name} ${s.phone} ${s.email}`.toLowerCase().includes(search.toLowerCase())), [suppliers, search]);
  const filteredPurchases = useMemo(() => purchases.filter((p) => `${p.purchaseNumber} ${p.supplier?.name || p.supplierName || ""}`.toLowerCase().includes(search.toLowerCase())), [purchases, search]);
  const subtotal = purchaseForm.items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.costPrice || 0), 0);
  const gstAmount = subtotal * Number(purchaseForm.gstRate || 0) / 100;

  const addSupplier = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await request("/suppliers", { method: "POST", body: JSON.stringify(supplierForm) });
      setSupplierForm({ name: "", contactPerson: "", phone: "", email: "", address: "", gstin: "", notes: "" });
      await loadAll(); setTab("suppliers");
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const updateItem = (index, field, value) => setPurchaseForm((current) => ({ ...current, items: current.items.map((item, i) => i === index ? { ...item, [field]: value, ...(field === "product" ? { costPrice: products.find((p) => p._id === value)?.costPrice ?? "" } : {}) } : item) }));
  const addItem = () => setPurchaseForm((current) => ({ ...current, items: [...current.items, { product: "", quantity: 1, costPrice: "" }] }));
  const removeItem = (index) => setPurchaseForm((current) => ({ ...current, items: current.items.filter((_, i) => i !== index) }));

  const savePurchase = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await request("/purchases", { method: "POST", body: JSON.stringify({ ...purchaseForm, gstRate: Number(purchaseForm.gstRate), items: purchaseForm.items.map((i) => ({ ...i, quantity: Number(i.quantity), costPrice: Number(i.costPrice) })) }) });
      setPurchaseForm({ supplier: "", gstRate: 0, notes: "", items: [{ product: "", quantity: 1, costPrice: "" }] });
      await loadAll(); await onStockChanged?.(); setTab("purchases");
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  return <div style={{ display: "grid", gap: 18 }}>
    <section className="inventory-section">
      <div className="section-header" style={{ alignItems: "center" }}>
        <div><h2>Supplier & Purchase Management</h2><p>Manage suppliers, record stock purchases and track purchase history.</p></div>
        <button type="button" style={buttonStyle} onClick={loadAll}><RefreshCw size={16} /> Refresh</button>
      </div>
      {error && <p role="alert" style={{ color: "#dc2626", margin: "12px 0" }}>{error}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}>
        {[ ["purchases", "Purchase History", ShoppingCart], ["newPurchase", "New Purchase", Plus], ["suppliers", "Suppliers", Truck], ["newSupplier", "Add Supplier", Plus] ].map(([key, label, Icon]) => <button key={key} type="button" onClick={() => { setTab(key); setError(""); }} style={{ ...buttonStyle, background: tab === key ? "#5969e9" : "#e9edf5", color: tab === key ? "#fff" : "#273044" }}><Icon size={16} />{label}</button>)}
      </div>
      {tab === "newSupplier" && <form onSubmit={addSupplier} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, marginTop: 20 }}>
        <label>Supplier name *<input required style={inputStyle} value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} /></label>
        <label>Contact person<input style={inputStyle} value={supplierForm.contactPerson} onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })} /></label>
        <label>Phone<input style={inputStyle} value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} /></label>
        <label>Email<input type="email" style={inputStyle} value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} /></label>
        <label>GSTIN<input style={inputStyle} value={supplierForm.gstin} onChange={(e) => setSupplierForm({ ...supplierForm, gstin: e.target.value.toUpperCase() })} /></label>
        <label>Address<input style={inputStyle} value={supplierForm.address} onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })} /></label>
        <label style={{ gridColumn: "1/-1" }}>Notes<textarea style={inputStyle} rows="2" value={supplierForm.notes} onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })} /></label>
        <button disabled={saving} style={{ ...buttonStyle, justifyContent: "center", gridColumn: "1/-1" }}><Save size={16} />{saving ? "Saving..." : "Save Supplier"}</button>
      </form>}
      {tab === "newPurchase" && <form onSubmit={savePurchase} style={{ display: "grid", gap: 14, marginTop: 20 }}>
        <label>Supplier *<select required style={inputStyle} value={purchaseForm.supplier} onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })}><option value="">Select supplier</option>{suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
        {purchaseForm.items.map((item, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) minmax(90px,1fr) minmax(110px,1fr) auto", gap: 10, alignItems: "end", padding: 12, border: "1px solid #e5e7eb", borderRadius: 10 }}>
          <label>Product *<select required style={inputStyle} value={item.product} onChange={(e) => updateItem(index, "product", e.target.value)}><option value="">Select product</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name} (Stock: {p.stock})</option>)}</select></label>
          <label>Quantity *<input required min="1" type="number" style={inputStyle} value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} /></label>
          <label>Cost price *<input required min="0" step="0.01" type="number" style={inputStyle} value={item.costPrice} onChange={(e) => updateItem(index, "costPrice", e.target.value)} /></label>
          <button type="button" title="Remove item" onClick={() => removeItem(index)} disabled={purchaseForm.items.length === 1} style={{ ...buttonStyle, background: "#fee2e2", color: "#b91c1c", padding: 11 }}><X size={16} /></button>
        </div>)}
        <button type="button" onClick={addItem} style={{ ...buttonStyle, justifySelf: "start", background: "#e9edf5", color: "#273044" }}><Plus size={16} /> Add product</button>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
          <label>GST rate (%)<input min="0" max="100" step="0.01" type="number" style={inputStyle} value={purchaseForm.gstRate} onChange={(e) => setPurchaseForm({ ...purchaseForm, gstRate: e.target.value })} /></label>
          <label>Notes<input style={inputStyle} value={purchaseForm.notes} onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })} /></label>
        </div>
        <div style={{ textAlign: "right", padding: 14, background: "#f5f7fb", borderRadius: 10, color: "#273044" }}><div>Subtotal: ₹{money(subtotal)}</div><div>GST: ₹{money(gstAmount)}</div><strong style={{ fontSize: 18 }}>Grand Total: ₹{money(subtotal + gstAmount)}</strong></div>
        <button disabled={saving || !suppliers.length || !products.length} style={{ ...buttonStyle, justifyContent: "center" }}><Save size={16} />{saving ? "Saving purchase..." : "Save Purchase & Update Stock"}</button>
        {!suppliers.length && <p style={{ color: "#b45309" }}>Add a supplier before recording a purchase.</p>}
      </form>}
      {(tab === "suppliers" || tab === "purchases") && <div style={{ marginTop: 18 }}>
        <div style={{ position: "relative", maxWidth: 360, marginBottom: 14 }}><Search size={16} style={{ position: "absolute", left: 11, top: 12, color: "#8490a3" }} /><input placeholder="Search records..." style={{ ...inputStyle, paddingLeft: 36 }} value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {loading ? <p>Loading records...</p> : tab === "suppliers" ? <div className="table-container"><table><thead><tr><th>Supplier</th><th>Contact</th><th>Phone</th><th>Email</th><th>GSTIN</th></tr></thead><tbody>{filteredSuppliers.map((s) => <tr key={s._id}><td>{s.name}</td><td>{s.contactPerson || "—"}</td><td>{s.phone || "—"}</td><td>{s.email || "—"}</td><td>{s.gstin || "—"}</td></tr>)}{!filteredSuppliers.length && <tr><td colSpan="5">No suppliers found.</td></tr>}</tbody></table></div> : <div className="table-container"><table><thead><tr><th>Purchase No.</th><th>Date</th><th>Supplier</th><th>Items</th><th>Subtotal</th><th>GST</th><th>Total</th></tr></thead><tbody>{filteredPurchases.map((p) => <tr key={p._id}><td>{p.purchaseNumber}</td><td>{new Date(p.createdAt).toLocaleString("en-IN")}</td><td>{p.supplier?.name || p.supplierName || "—"}</td><td>{p.items?.length || 0}</td><td>₹{money(p.subtotal)}</td><td>₹{money(p.gstAmount)}</td><td>₹{money(p.grandTotal)}</td></tr>)}{!filteredPurchases.length && <tr><td colSpan="7">No purchases found.</td></tr>}</tbody></table></div>}
      </div>}
    </section>
  </div>;
}
