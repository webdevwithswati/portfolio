/* Demo checkout. Payment details are checked and then discarded. */
(function () {
  const form = document.getElementById("checkout-form");
  const summary = document.getElementById("order-summary");
  const confirmation = document.getElementById("confirmation");
  if (!form || !summary || !confirmation) return;

  const ORDER_KEY = "shopsphere-last-order";

  function money(value) {
    return ShopData.formatMoney(value);
  }

  function renderSummary() {
    const { lines, subtotal, shipping, total } = ShopCart.totals();
    if (!lines.length) {
      summary.innerHTML = `<h2>Order summary</h2><p>Your cart is empty.</p><a class="btn btn-primary" href="products.html">Browse products</a>`;
      form.querySelector('[type="submit"]').disabled = true;
      return;
    }
    form.querySelector('[type="submit"]').disabled = false;
    summary.innerHTML = `<h2>Order summary</h2>
      <ul class="summary-lines">
        ${lines
          .map(
            (line) => `<li><span>${line.product.name} × ${line.qty}</span><span>${money(line.lineTotal)}</span></li>`
          )
          .join("")}
      </ul>
      <p><span>Subtotal</span><span>${money(subtotal)}</span></p>
      <p><span>Delivery</span><span>${shipping === 0 ? "Free" : money(shipping)}</span></p>
      <p class="total"><span>Total</span><span>${money(total)}</span></p>`;
  }

  function showPayment(method) {
    document.getElementById("upi-fields").hidden = method !== "upi";
    document.getElementById("card-fields").hidden = method !== "card";
  }

  const sameBilling = document.getElementById("same-billing");
  const billingFields = document.getElementById("billing-fields");
  sameBilling?.addEventListener("change", () => {
    billingFields.hidden = sameBilling.checked;
  });

  function setError(name, message) {
    const input = form.querySelector(`[name="${name}"]`);
    const error = input?.parentElement.querySelector(".field-error");
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
    if (error) error.textContent = message;
    return !message;
  }

  function showConfirmation(order) {
    order.subtotal = order.subtotal ?? order.total;
    order.shipping = order.shipping ?? 0;
    order.invoice = order.invoice || order.id;
    order.date = order.date || "";
    order.email = order.email || "";
    order.phone = order.phone || "";
    order.billName = order.billName || order.name;
    order.billAddress = order.billAddress || order.address;
    order.billCity = order.billCity || order.city;
    order.billState = order.billState || order.state;
    order.billPincode = order.billPincode || order.pincode;
    order.items = (order.items || []).map((item) => ({
      ...item,
      rate: item.rate ?? Math.round(item.lineTotal / (item.qty || 1)),
    }));
    form.closest(".checkout-layout").hidden = true;
    confirmation.hidden = false;
    const taxable = Math.round(order.total / 1.18);
    const gst = order.total - taxable;
    const cgst = Math.round(gst / 2);
    const sgst = gst - cgst;
    const rows = (order.items || [])
      .map(
        (item, index) => `<tr>
          <td>${index + 1}</td>
          <td>${item.name}</td>
          <td>${item.qty}</td>
          <td>${money(item.rate)}</td>
          <td>${money(item.lineTotal)}</td>
        </tr>`
      )
      .join("");
    confirmation.innerHTML = `<article class="invoice">
      <header class="invoice-top">
        <div>
          <p class="kicker">Tax invoice</p>
          <h1>ShopSphere</h1>
          <p>DLF Galleria, Sector V, Salt Lake<br />Kolkata 700091<br />GSTIN 19AASCS8421Q1ZV<br />care@shopsphere.in</p>
        </div>
        <div class="invoice-meta">
          <p><span>Invoice</span><strong>${order.invoice}</strong></p>
          <p><span>Order</span><strong>${order.id}</strong></p>
          <p><span>Date</span><strong>${order.date}</strong></p>
          <p><span>Payment</span><strong>${order.payment}</strong></p>
        </div>
      </header>
      <div class="invoice-people">
        <div>
          <h2>Bill to</h2>
          <p>${order.billName}<br />${order.billAddress}<br />${order.billCity}, ${order.billState} ${order.billPincode}<br />${order.phone}<br />${order.email}</p>
        </div>
        <div>
          <h2>Ship to</h2>
          <p>${order.name}<br />${order.address}<br />${order.city}, ${order.state} ${order.pincode}</p>
        </div>
      </div>
      <table class="invoice-table">
        <thead>
          <tr><th>#</th><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="invoice-totals">
        <p><span>Subtotal</span><span>${money(order.subtotal)}</span></p>
        <p><span>Delivery</span><span>${order.shipping === 0 ? "Free" : money(order.shipping)}</span></p>
        <p class="total"><span>Amount payable</span><span>${money(order.total)}</span></p>
      </div>
      <p class="muted">Includes CGST ${money(cgst)} and SGST ${money(sgst)} on a taxable value of ${money(taxable)}.</p>
      <div class="invoice-actions">
        <button class="btn btn-navy" id="print-invoice" type="button">Print invoice</button>
        <a class="btn btn-primary" id="continue-shopping" href="products.html">Continue shopping</a>
      </div>
    </article>`;
  }

  form.addEventListener("change", (event) => {
    if (event.target.name === "payment") showPayment(event.target.value);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const { lines, subtotal, shipping, total } = ShopCart.totals();
    let valid = true;
    valid = setError("name", data.name.trim() ? "" : "Enter your full name.") && valid;
    valid = setError("email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? "" : "Enter a valid email.") && valid;
    valid = setError("phone", /^[6-9]\d{9}$/.test(data.phone) ? "" : "Enter a 10-digit mobile number.") && valid;
    valid = setError("address", data.address.trim().length > 5 ? "" : "Enter a delivery address.") && valid;
    valid = setError("city", data.city.trim() ? "" : "Enter a city.") && valid;
    valid = setError("state", data.state.trim() ? "" : "Enter a state.") && valid;
    valid = setError("pincode", /^\d{6}$/.test(data.pincode) ? "" : "Enter a 6-digit PIN code.") && valid;
    const same = sameBilling.checked;
    if (!same) {
      valid = setError("billName", (data.billName || "").trim() ? "" : "Enter the billing name.") && valid;
      valid = setError("billAddress", (data.billAddress || "").trim().length > 5 ? "" : "Enter the billing address.") && valid;
      valid = setError("billCity", (data.billCity || "").trim() ? "" : "Enter the billing city.") && valid;
      valid = setError("billState", (data.billState || "").trim() ? "" : "Enter the billing state.") && valid;
      valid = setError("billPincode", /^\d{6}$/.test(data.billPincode || "") ? "" : "Enter a 6-digit PIN code.") && valid;
    }
    if (!data.payment) valid = false;
    if (data.payment === "upi") {
      valid = setError("upi", /^[\w.-]{2,}@[\w.-]{2,}$/.test(data.upi || "") ? "" : "Enter a UPI ID such as name@bank.") && valid;
    }
    if (data.payment === "card") {
      valid = setError("card", /^\d{16}$/.test((data.card || "").replace(/\s/g, "")) ? "" : "Enter a 16-digit card number.") && valid;
      valid = setError("expiry", /^(0[1-9]|1[0-2])\/\d{2}$/.test(data.expiry || "") ? "" : "Use MM/YY.") && valid;
      valid = setError("cvv", /^\d{3}$/.test(data.cvv || "") ? "" : "Enter 3 digits.") && valid;
    }
    if (!lines.length) {
      toast("Add a product before placing an order.");
      return;
    }
    if (!valid) {
      toast("Check the highlighted fields.");
      return;
    }

    const orderId = `SS-${Date.now().toString().slice(-8)}`;
    const order = {
      id: orderId,
      invoice: `INV-${orderId.slice(3)}`,
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone.trim(),
      address: data.address.trim(),
      city: data.city.trim(),
      state: data.state.trim(),
      pincode: data.pincode.trim(),
      billName: same ? data.name.trim() : data.billName.trim(),
      billAddress: same ? data.address.trim() : data.billAddress.trim(),
      billCity: same ? data.city.trim() : data.billCity.trim(),
      billState: same ? data.state.trim() : data.billState.trim(),
      billPincode: same ? data.pincode.trim() : data.billPincode.trim(),
      payment: data.payment === "upi" ? "UPI" : data.payment === "card" ? "Card" : "Cash on delivery",
      subtotal,
      shipping,
      total,
      items: lines.map((line) => ({
        name: line.product.name,
        qty: line.qty,
        rate: line.product.price,
        lineTotal: line.lineTotal,
      })),
    };
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(order));
    showConfirmation(order);
    ShopCart.clear();
  });

  confirmation.addEventListener("click", (event) => {
    if (event.target.id === "print-invoice") window.print();
    if (event.target.id === "continue-shopping") sessionStorage.removeItem(ORDER_KEY);
  });

  const saved = account();
  if (saved) {
    form.name.value = saved.name;
    form.email.value = saved.email;
  }

  const existing = sessionStorage.getItem(ORDER_KEY);
  if (existing && !ShopCart.getCart().length) {
    showConfirmation(JSON.parse(existing));
  } else {
    showPayment(form.payment.value);
    renderSummary();
  }

  window.addEventListener("shopsphere:cart", () => {
    if (!confirmation.hidden) return;
    renderSummary();
  });
})();
