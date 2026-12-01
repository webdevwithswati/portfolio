/* Catalog search, category filter, price filter, and sorting. */
(function () {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const categoryBox = document.getElementById("category-filters");
  const minInput = document.getElementById("min-price");
  const maxInput = document.getElementById("max-price");
  const range = document.getElementById("price-range");
  const sort = document.getElementById("sort");
  const search = document.getElementById("site-search");
  const count = document.getElementById("result-count");
  const title = document.getElementById("catalog-title");
  const priceCap = Math.max(...ShopData.products.map((product) => product.price));

  range.max = String(priceCap);
  maxInput.max = String(priceCap);

  categoryBox.innerHTML = ["All", ...ShopData.categories]
    .map((name) => `<button type="button" class="chip" data-category="${name}">${name}</button>`)
    .join("");

  function readState() {
    const params = new URLSearchParams(location.search);
    return {
      q: params.get("q") || "",
      category: params.get("category") || "All",
      min: Number(params.get("min") || 0),
      max: Number(params.get("max") || priceCap),
      sort: params.get("sort") || "featured",
      view: params.get("view") || "",
    };
  }

  function writeState(next) {
    const params = new URLSearchParams();
    if (next.q) params.set("q", next.q);
    if (next.category && next.category !== "All") params.set("category", next.category);
    if (next.min > 0) params.set("min", String(next.min));
    if (next.max < priceCap) params.set("max", String(next.max));
    if (next.sort && next.sort !== "featured") params.set("sort", next.sort);
    if (next.view) params.set("view", next.view);
    const query = params.toString();
    history.replaceState(null, "", query ? `${location.pathname}?${query}` : location.pathname);
    render();
  }

  function render() {
    const state = readState();
    if (search && document.activeElement !== search) search.value = state.q;
    minInput.value = String(state.min);
    maxInput.value = String(state.max);
    range.value = String(state.max);
    sort.value = state.sort;
    categoryBox.querySelectorAll(".chip").forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.category === state.category);
    });

    let list = ShopData.products.slice();
    if (state.view === "wishlist") list = list.filter((product) => ShopCart.hasWish(product.id));
    if (state.q) {
      const query = state.q.toLowerCase();
      list = list.filter((product) => `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query));
    }
    if (state.category !== "All") list = list.filter((product) => product.category === state.category);
    list = list.filter((product) => product.price >= state.min && product.price <= state.max);
    if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (state.sort === "popular") list.sort((a, b) => b.popularity - a.popularity);

    if (state.view === "wishlist") title.textContent = "Wishlist";
    else if (state.q) title.textContent = `Results for “${state.q}”`;
    else if (state.category !== "All") title.textContent = state.category;
    else title.textContent = "All products";

    count.textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
    grid.innerHTML = list.length
      ? list.map(ShopData.cardHTML).join("")
      : `<div class="empty empty--inline"><h2>No products match</h2><p>Try another search, category, or price range.</p></div>`;
  }

  categoryBox.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-category]");
    if (!chip) return;
    writeState({ ...readState(), category: chip.dataset.category });
  });

  sort.addEventListener("change", () => writeState({ ...readState(), sort: sort.value }));

  function pushPrice() {
    const min = Math.max(0, Number(minInput.value) || 0);
    const max = Math.max(min, Number(maxInput.value) || priceCap);
    writeState({ ...readState(), min, max });
  }

  minInput.addEventListener("change", pushPrice);
  maxInput.addEventListener("change", pushPrice);
  range.addEventListener("input", () => {
    const current = readState();
    const max = Math.max(current.min, Number(range.value));
    maxInput.value = String(max);
    writeState({ ...current, max });
  });

  let timer = 0;
  search?.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => writeState({ ...readState(), q: search.value.trim() }), 180);
  });
  search?.form?.addEventListener("submit", (event) => {
    event.preventDefault();
    writeState({ ...readState(), q: search.value.trim() });
  });

  document.getElementById("clear-filters")?.addEventListener("click", () => {
    writeState({ q: "", category: "All", min: 0, max: priceCap, sort: "featured", view: readState().view });
    if (search) search.value = "";
  });

  document.getElementById("filter-toggle")?.addEventListener("click", () => {
    document.getElementById("filters").classList.toggle("is-open");
  });

  window.addEventListener("shopsphere:wish", () => {
    if (readState().view === "wishlist") render();
  });

  render();
})();
