window.toast = function toast(message) {
  let stack = document.getElementById("toasts");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toasts";
    stack.className = "toasts";
    document.body.appendChild(stack);
  }
  const item = document.createElement("p");
  item.className = "toast";
  item.textContent = message;
  stack.appendChild(item);
  window.setTimeout(() => item.remove(), 2600);
};

function renderRecent(exceptId) {
  const section = document.getElementById("recent-section");
  const grid = document.getElementById("recent-grid");
  if (!section || !grid) return;
  const cards = ShopCart.recent()
    .filter((id) => id !== exceptId)
    .map((id) => ShopData.cardHTML(ShopData.getProduct(id)))
    .join("");
  section.hidden = !cards;
  grid.innerHTML = cards;
}

function mountHome() {
  const trending = document.getElementById("trending-grid");
  if (!trending) return;
  const byTag = (tag) => ShopData.products.filter((product) => product.tags.includes(tag));
  trending.innerHTML = byTag("trending").map(ShopData.cardHTML).join("");
  document.getElementById("bestseller-grid").innerHTML = byTag("bestseller").map(ShopData.cardHTML).join("");
  document.getElementById("recommended-grid").innerHTML = byTag("recommended").map(ShopData.cardHTML).join("");
  const deal = ShopData.products.slice().sort((a, b) => ShopData.discountOf(b) - ShopData.discountOf(a))[0];
  const dealRoot = document.getElementById("deal");
  if (deal && dealRoot) {
    dealRoot.innerHTML = `<div>
        <p class="kicker">Special discount</p>
        <h2>${deal.name}</h2>
        <p>${ShopData.discountOf(deal)}% off today · ${ShopData.formatMoney(deal.price)} <s>${ShopData.formatMoney(deal.mrp)}</s></p>
        <a class="btn btn-primary" href="product-details.html?id=${deal.id}">View offer</a>
      </div>
      <a href="product-details.html?id=${deal.id}">${ShopData.art(deal)}</a>`;
  }
  renderRecent();
}

function mountDetail() {
  const root = document.getElementById("detail-root");
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id");
  const product = ShopData.getProduct(id);
  if (!product) {
    root.innerHTML = `<div class="empty"><h1>This product is unavailable</h1><p>It may be out of stock or no longer sold.</p><a class="btn btn-primary" href="products.html">Back to shop</a></div>`;
    return;
  }
  ShopCart.remember(product.id);
  root.innerHTML = ShopData.detailHTML(product);
  document.title = `${product.name} | ShopSphere`;
  const related = document.getElementById("related-grid");
  if (related) {
    related.innerHTML = ShopData.products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4)
      .map(ShopData.cardHTML)
      .join("");
  }
  renderRecent(product.id);
}

function ensureModals() {
  if (document.getElementById("quick-modal")) return;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<div class="modal" id="quick-modal" hidden>
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="quick-title">
        <button class="icon-btn modal-close" type="button" data-close aria-label="Close dialog">×</button>
        <div id="quick-body"></div>
      </div>
    </div>
    <div class="modal" id="account-modal" hidden>
      <div class="modal-card modal-card--narrow" role="dialog" aria-modal="true" aria-labelledby="account-title">
        <button class="icon-btn modal-close" type="button" data-close aria-label="Close dialog">×</button>
        <h2 id="account-title">Sign in</h2>
        <p class="muted">Use your name and email to keep your wishlist and orders together.</p>
        <form id="account-form">
          <label>Name <input name="name" required autocomplete="name" placeholder="Your name" /><span class="field-error"></span></label>
          <label>Email <input name="email" type="email" required autocomplete="email" placeholder="you@email.com" /><span class="field-error"></span></label>
          <button class="btn btn-primary" type="submit">Continue</button>
        </form>
        <button class="btn btn-ghost" type="button" id="sign-out" hidden>Sign out</button>
      </div>
    </div>`
  );
}

function account() {
  try {
    return JSON.parse(localStorage.getItem("shopsphere-account") || "null");
  } catch (error) {
    return null;
  }
}

function paintAccount() {
  const button = document.getElementById("account-btn");
  const saved = account();
  if (button) button.textContent = saved ? saved.name.split(" ")[0] : "Sign in";
  const form = document.getElementById("account-form");
  const signOut = document.getElementById("sign-out");
  if (!form || !signOut) return;
  signOut.hidden = !saved;
  form.hidden = Boolean(saved);
  if (saved) {
    form.name.value = saved.name;
    form.email.value = saved.email;
  }
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.hidden = false;
  const close = modal.querySelector("[data-close]");
  if (close) close.focus();
}

function closeModals() {
  document.querySelectorAll(".modal").forEach((modal) => {
    modal.hidden = true;
  });
}

function openQuick(id) {
  const product = ShopData.getProduct(id);
  const body = document.getElementById("quick-body");
  if (!product || !body) return;
  const on = ShopCart.hasWish(id);
  body.innerHTML = `<div class="quick">
      <div class="quick-art">${ShopData.art(product)}</div>
      <div>
        <p class="kicker">${product.category}</p>
        <h2 id="quick-title">${product.name}</h2>
        <p class="rating-row">${ShopData.stars(product.rating)} <span>${product.rating}</span></p>
        <p class="price-row"><strong>${ShopData.formatMoney(product.price)}</strong> <s>${ShopData.formatMoney(product.mrp)}</s></p>
        <p>${product.description}</p>
        <p class="stock">${ShopData.stockLabel(product)}</p>
        <div class="btn-row">
          <button class="btn btn-primary" type="button" data-add="${product.id}">Add to Cart</button>
          <a class="btn btn-ghost" href="product-details.html?id=${product.id}">Full details</a>
          <button class="btn btn-ghost wish-inline${on ? " is-on" : ""}" type="button" data-wish="${product.id}" aria-pressed="${on}">${on ? "Saved" : "Wishlist"}</button>
        </div>
      </div>
    </div>`;
  openModal("quick-modal");
}

function bindChrome() {
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.nav === page);
  });

  const menu = document.getElementById("menu-toggle");
  const nav = document.getElementById("primary-nav");
  if (menu && nav) {
    menu.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      menu.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        document.body.classList.remove("nav-open");
        menu.setAttribute("aria-expanded", "false");
      });
    });
  }

  const themeButton = document.getElementById("theme-toggle");
  if (themeButton) {
    themeButton.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("shopsphere-theme", next);
    });
  }

  const params = new URLSearchParams(location.search);
  const search = document.getElementById("site-search");
  if (search && params.get("q")) search.value = params.get("q");

  document.getElementById("account-btn")?.addEventListener("click", () => {
    paintAccount();
    openModal("account-modal");
  });

  document.addEventListener("click", (event) => {
    if (event.target.classList.contains("modal") || event.target.closest("[data-close]")) closeModals();

    const add = event.target.closest("[data-add]");
    if (add) {
      const qty = add.dataset.useQty ? Number(document.getElementById("qty")?.value || 1) : 1;
      ShopCart.add(add.dataset.add, qty);
    }

    const buy = event.target.closest("[data-buy]");
    if (buy) {
      const qty = Number(document.getElementById("qty")?.value || 1);
      if (ShopCart.add(buy.dataset.buy, qty, { silent: true })) location.href = "checkout.html";
    }

    const wish = event.target.closest("[data-wish]");
    if (wish) ShopCart.toggleWish(wish.dataset.wish);

    const quick = event.target.closest("[data-quick]");
    if (quick) openQuick(quick.dataset.quick);

    const remove = event.target.closest("[data-remove]");
    if (remove) ShopCart.remove(remove.dataset.remove);

    const delta = event.target.closest("[data-delta]");
    if (delta) ShopCart.change(delta.dataset.id, Number(delta.dataset.delta));

    const step = event.target.closest("[data-step]");
    if (step) {
      const input = document.getElementById("qty");
      if (!input) return;
      const max = Number(input.max || 99);
      const min = Number(input.min || 1);
      input.value = String(Math.min(max, Math.max(min, Number(input.value || 1) + Number(step.dataset.step))));
    }

    const faq = event.target.closest(".faq-q");
    if (faq) {
      const open = faq.getAttribute("aria-expanded") === "true";
      faq.setAttribute("aria-expanded", String(!open));
      const panel = faq.nextElementSibling;
      if (panel) panel.hidden = open;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModals();
  });

  document.getElementById("account-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!data.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      toast("Enter your name and a valid email.");
      return;
    }
    localStorage.setItem("shopsphere-account", JSON.stringify({ name: data.name.trim(), email: data.email.trim() }));
    paintAccount();
    closeModals();
    toast("Signed in");
  });

  document.getElementById("sign-out")?.addEventListener("click", () => {
    localStorage.removeItem("shopsphere-account");
    paintAccount();
    closeModals();
    toast("Signed out");
  });

  const newsletter = document.getElementById("newsletter-form");
  newsletter?.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = String(new FormData(newsletter).get("email") || "");
    const status = document.getElementById("newsletter-status");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.textContent = "Enter a valid email address.";
      return;
    }
    const list = JSON.parse(localStorage.getItem("shopsphere-news") || "[]");
    if (!list.includes(email)) list.push(email);
    localStorage.setItem("shopsphere-news", JSON.stringify(list));
    status.textContent = "You're subscribed. Watch your inbox for new arrivals.";
    newsletter.reset();
  });

  const contact = document.getElementById("contact-form");
  contact?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(contact));
    const status = document.getElementById("contact-status");
    contact.querySelectorAll(".field-error").forEach((node) => {
      node.textContent = "";
    });
    let valid = true;
    if (!data.name.trim()) {
      contact.querySelector('[name="name"]').nextElementSibling.textContent = "Enter your name.";
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      contact.querySelector('[name="email"]').nextElementSibling.textContent = "Enter a valid email.";
      valid = false;
    }
    if (data.message.trim().length < 8) {
      contact.querySelector('[name="message"]').nextElementSibling.textContent = "Write a short message.";
      valid = false;
    }
    if (!valid) return;
    status.textContent = "Thanks. We'll reply within one business day.";
    contact.reset();
  });
}

ensureModals();
bindChrome();
paintAccount();
mountHome();
mountDetail();
ShopCart.updateBadges();
