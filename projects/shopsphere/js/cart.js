/* Cart, wishlist, and recently viewed items stay in this browser only. */
const ShopCart = (() => {
  const CART_KEY = "shopsphere-cart";
  const WISH_KEY = "shopsphere-wishlist";
  const RECENT_KEY = "shopsphere-recent";

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function getCart() {
    return read(CART_KEY).filter((item) => item && item.id && item.qty > 0);
  }

  function getWish() {
    return read(WISH_KEY).filter((id) => ShopData.getProduct(id));
  }

  function notify(message) {
    if (typeof window.toast === "function") window.toast(message);
  }

  function updateBadges() {
    const cartCount = getCart().reduce((sum, item) => sum + item.qty, 0);
    const cartEl = document.getElementById("cart-count");
    const wishEl = document.getElementById("wish-count");
    if (cartEl) cartEl.textContent = String(cartCount);
    if (wishEl) wishEl.textContent = String(getWish().length);
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateBadges();
    window.dispatchEvent(new Event("shopsphere:cart"));
  }

  function add(id, qty = 1, options = {}) {
    const product = ShopData.getProduct(id);
    if (!product) return false;
    const amount = Math.max(1, Number(qty) || 1);
    if (product.stock <= 0) {
      notify("This item is out of stock.");
      return false;
    }
    const cart = getCart();
    const line = cart.find((item) => item.id === id);
    const nextQty = (line ? line.qty : 0) + amount;
    if (nextQty > product.stock) {
      notify(`Only ${product.stock} available.`);
      return false;
    }
    if (line) line.qty = nextQty;
    else cart.push({ id, qty: amount });
    saveCart(cart);
    if (!options.silent) notify(`${product.name} added to cart`);
    return true;
  }

  function change(id, delta) {
    const product = ShopData.getProduct(id);
    const cart = getCart();
    const line = cart.find((item) => item.id === id);
    if (!line || !product) return;
    const next = line.qty + delta;
    if (next <= 0) {
      saveCart(cart.filter((item) => item.id !== id));
      notify("Removed from cart");
      return;
    }
    if (next > product.stock) {
      notify(`Only ${product.stock} available.`);
      return;
    }
    line.qty = next;
    saveCart(cart);
  }

  function remove(id) {
    saveCart(getCart().filter((item) => item.id !== id));
    notify("Removed from cart");
  }

  function clear() {
    saveCart([]);
  }

  function totals() {
    const lines = getCart()
      .map((item) => {
        const product = ShopData.getProduct(item.id);
        if (!product) return null;
        return { ...item, product, lineTotal: product.price * item.qty };
      })
      .filter(Boolean);
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const shipping = subtotal === 0 || subtotal >= 999 ? 0 : 49;
    return { lines, subtotal, shipping, total: subtotal + shipping };
  }

  function hasWish(id) {
    return getWish().includes(id);
  }

  function toggleWish(id) {
    const product = ShopData.getProduct(id);
    if (!product) return;
    const list = getWish();
    const on = list.includes(id);
    const next = on ? list.filter((item) => item !== id) : [id, ...list];
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
    updateBadges();
    document.querySelectorAll(`[data-wish="${id}"]`).forEach((button) => {
      const saved = !on;
      button.classList.toggle("is-on", saved);
      button.setAttribute("aria-pressed", String(saved));
      if (button.classList.contains("wish-inline")) button.textContent = saved ? "Saved" : "Wishlist";
      else button.textContent = saved ? "♥" : "♡";
    });
    notify(on ? "Removed from wishlist" : "Saved to wishlist");
    window.dispatchEvent(new Event("shopsphere:wish"));
  }

  function remember(id) {
    const list = read(RECENT_KEY).filter((item) => item !== id && ShopData.getProduct(item));
    list.unshift(id);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
  }

  function recent() {
    return read(RECENT_KEY).filter((id) => ShopData.getProduct(id));
  }

  function renderCart() {
    const list = document.getElementById("cart-items");
    const summary = document.getElementById("cart-summary");
    if (!list || !summary) return;
    const { lines, subtotal, shipping, total } = totals();
    if (!lines.length) {
      list.innerHTML = `<div class="empty">
        <svg viewBox="0 0 120 90" aria-hidden="true"><rect x="18" y="28" width="84" height="50" rx="10" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 22h18l10 40h62" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="78" r="5" fill="currentColor"/><circle cx="82" cy="78" r="5" fill="currentColor"/></svg>
        <h2>Your cart is empty</h2>
        <p>Looks like you haven't added anything yet.</p>
        <a class="btn btn-primary" href="products.html">Continue shopping</a>
      </div>`;
      summary.innerHTML = "";
      return;
    }
    list.innerHTML = lines
      .map(
        (line) => `<article class="cart-line">
          <a href="product-details.html?id=${line.id}" class="cart-art">${ShopData.art(line.product)}</a>
          <div>
            <h2><a href="product-details.html?id=${line.id}">${line.product.name}</a></h2>
            <p class="muted">${line.product.category}</p>
            <p class="price-row"><strong>${ShopData.formatMoney(line.product.price)}</strong></p>
            <div class="qty-control">
              <button type="button" data-delta="-1" data-id="${line.id}" aria-label="Decrease quantity">−</button>
              <span>${line.qty}</span>
              <button type="button" data-delta="1" data-id="${line.id}" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="cart-line__end">
            <strong>${ShopData.formatMoney(line.lineTotal)}</strong>
            <button class="text-link" type="button" data-remove="${line.id}">Remove</button>
          </div>
        </article>`
      )
      .join("");
    summary.innerHTML = `<h2>Order summary</h2>
      <p><span>Subtotal</span><span>${ShopData.formatMoney(subtotal)}</span></p>
      <p><span>Delivery</span><span>${shipping === 0 ? "Free" : ShopData.formatMoney(shipping)}</span></p>
      <p class="total"><span>Total</span><span>${ShopData.formatMoney(total)}</span></p>
      <p class="muted">Free delivery on orders of ${ShopData.formatMoney(999)} and above.</p>
      <a class="btn btn-primary" href="checkout.html">Proceed to Checkout</a>
      <a class="btn btn-ghost" href="products.html">Continue Shopping</a>`;
  }

  updateBadges();
  window.addEventListener("shopsphere:cart", renderCart);
  if (document.getElementById("cart-items")) renderCart();

  return {
    add,
    change,
    remove,
    clear,
    totals,
    hasWish,
    toggleWish,
    remember,
    recent,
    updateBadges,
    getCart,
  };
})();
