/* Sample catalog for the ShopSphere demo. Prices are in Indian rupees. */
const ShopData = (() => {
  const products = [
    {
      id: "aeropulse",
      name: "AeroPulse Wireless Headphones",
      category: "Electronics",
      price: 2499,
      mrp: 3999,
      rating: 4.6,
      reviewCount: 128,
      popularity: 96,
      stock: 18,
      tags: ["trending", "recommended"],
      description: "Over-ear headphones with cushioned pads and a battery meant for a full day of lectures and playlists.",
      note: "Soft ear cushions and enough battery for a long study day.",
      points: ["Bluetooth listening", "Fold-flat case", "About 24 hours of playback"],
      c1: "#14325c",
      c2: "#f97316",
    },
    {
      id: "orbit",
      name: "Orbit Fit Smartwatch",
      category: "Electronics",
      price: 3299,
      mrp: 4999,
      rating: 4.4,
      reviewCount: 86,
      popularity: 90,
      stock: 11,
      tags: ["trending"],
      description: "A lightweight watch for steps, reminders, and a quiet screen that is easy to read in daylight.",
      note: "The strap is comfortable and the step count matched my phone.",
      points: ["Heart-rate display", "Two strap colors in the box", "Water-resistant for daily wear"],
      c1: "#10243f",
      c2: "#38bdf8",
    },
    {
      id: "aurora",
      name: "Aurora Mini Speaker",
      category: "Electronics",
      price: 1799,
      mrp: 2799,
      rating: 4.7,
      reviewCount: 210,
      popularity: 98,
      stock: 24,
      tags: ["bestseller"],
      description: "A compact speaker with a warm sound for a desk or a small room.",
      note: "Louder than it looks, and it pairs quickly with my laptop.",
      points: ["Room-filling volume", "USB-C charging", "Carry loop on the back"],
      c1: "#1e1b4b",
      c2: "#fb7185",
    },
    {
      id: "novacase",
      name: "NovaBook 14 Laptop Sleeve",
      category: "Electronics",
      price: 899,
      mrp: 1499,
      rating: 4.3,
      reviewCount: 54,
      popularity: 70,
      stock: 30,
      tags: ["recommended"],
      description: "A padded sleeve that fits a 14-inch laptop plus a slim notebook.",
      note: "Fits my 14-inch laptop with the charger in the front pocket.",
      points: ["Padded walls", "Water-resistant shell", "Front slip pocket"],
      c1: "#1f2937",
      c2: "#94a3b8",
    },
    {
      id: "citystride",
      name: "CityStride Running Shoes",
      category: "Sports",
      price: 2199,
      mrp: 3499,
      rating: 4.5,
      reviewCount: 143,
      popularity: 94,
      stock: 15,
      tags: ["bestseller"],
      description: "Light trainers with a cushioned sole for campus walks and easy runs.",
      note: "Cushioning is soft without feeling unstable on pavements.",
      points: ["Breathable knit", "Cushioned midsole", "Everyday running fit"],
      c1: "#0f3d36",
      c2: "#34d399",
    },
    {
      id: "pulsefit",
      name: "PulseFit Yoga Mat",
      category: "Sports",
      price: 899,
      mrp: 1499,
      rating: 4.4,
      reviewCount: 77,
      popularity: 73,
      stock: 22,
      tags: ["recommended"],
      description: "A 6 mm mat with a grippy surface that rolls up for a hostel cupboard.",
      note: "Does not slide on tile, and it is easy to wipe down.",
      points: ["6 mm cushion", "Carry strap included", "Closed-cell surface"],
      c1: "#3f1d2e",
      c2: "#fb7185",
    },
    {
      id: "summit",
      name: "Summit Steel Bottle",
      category: "Sports",
      price: 499,
      mrp: 899,
      rating: 4.2,
      reviewCount: 61,
      popularity: 66,
      stock: 40,
      tags: [],
      description: "A 750 ml steel bottle that keeps water cold through a class day.",
      note: "Still cold in the afternoon, and the lid does not leak in my bag.",
      points: ["750 ml", "Leak-resistant lid", "Powder-coated body"],
      c1: "#134e4a",
      c2: "#5eead4",
    },
    {
      id: "silkline",
      name: "Silkline Cotton Shirt",
      category: "Fashion",
      price: 999,
      mrp: 1799,
      rating: 4.3,
      reviewCount: 39,
      popularity: 68,
      stock: 16,
      tags: ["trending"],
      description: "An easy cotton shirt with a clean collar for college and interviews.",
      note: "The cotton is light and the collar stays neat.",
      points: ["Breathable cotton", "Regular fit", "Machine wash cold"],
      c1: "#312e81",
      c2: "#c4b5fd",
    },
    {
      id: "nimbus",
      name: "Nimbus Everyday Hoodie",
      category: "Fashion",
      price: 1899,
      mrp: 2999,
      rating: 4.6,
      reviewCount: 102,
      popularity: 88,
      stock: 12,
      tags: ["bestseller"],
      description: "A mid-weight hoodie with a roomy pocket and a hood that stays put.",
      note: "Warm enough for an air-conditioned lab without feeling bulky.",
      points: ["Fleece lining", "Kangaroo pocket", "Ribbed cuffs"],
      c1: "#1e293b",
      c2: "#64748b",
    },
    {
      id: "trailpack",
      name: "TrailPack Day Backpack",
      category: "Fashion",
      price: 1599,
      mrp: 2499,
      rating: 4.5,
      reviewCount: 91,
      popularity: 84,
      stock: 9,
      tags: ["recommended"],
      description: "A 20-litre backpack with a laptop sleeve and a bottle pocket.",
      note: "The laptop sleeve is padded and the straps do not dig in.",
      points: ["Fits a 15-inch laptop", "Side bottle pocket", "Weather-resistant fabric"],
      c1: "#3f2a1d",
      c2: "#d6a06a",
    },
    {
      id: "clarity",
      name: "Clarity Blue-Light Glasses",
      category: "Fashion",
      price: 1199,
      mrp: 1999,
      rating: 4.1,
      reviewCount: 47,
      popularity: 60,
      stock: 20,
      tags: [],
      description: "Light frames with blue-light lenses for long hours in front of a screen.",
      note: "Light on the nose, and the case fits in a sleeve pocket.",
      points: ["Blue-light lenses", "Spring hinges", "Hard case included"],
      c1: "#0f172a",
      c2: "#7dd3fc",
    },
    {
      id: "lumendesk",
      name: "LumenDesk LED Lamp",
      category: "Home",
      price: 1299,
      mrp: 1999,
      rating: 4.8,
      reviewCount: 166,
      popularity: 97,
      stock: 14,
      tags: ["bestseller", "trending"],
      description: "A dimmable desk lamp with a warm-to-cool range for reading and late assignments.",
      note: "The dimmer is smooth and the arm stays where I put it.",
      points: ["Three color temperatures", "Touch dimmer", "USB charging port"],
      c1: "#3b2f1a",
      c2: "#fbbf24",
    },
    {
      id: "harbor",
      name: "Harbor Mug Set",
      category: "Home",
      price: 799,
      mrp: 1199,
      rating: 4.4,
      reviewCount: 58,
      popularity: 64,
      stock: 28,
      tags: [],
      description: "A set of two stoneware mugs with a glaze that is easy to hold.",
      note: "Nice weight, and the glaze has not stained after tea.",
      points: ["Set of two", "Microwave safe", "350 ml each"],
      c1: "#1c3d5a",
      c2: "#93c5fd",
    },
    {
      id: "botanica",
      name: "Botanica Room Diffuser",
      category: "Home",
      price: 749,
      mrp: 1299,
      rating: 4.3,
      reviewCount: 44,
      popularity: 62,
      stock: 19,
      tags: [],
      description: "A quiet reed diffuser with a light citrus and cotton scent.",
      note: "The scent stays gentle instead of filling the whole room.",
      points: ["Reed sticks included", "Lasts about 6 weeks", "Glass bottle"],
      c1: "#14532d",
      c2: "#86efac",
    },
    {
      id: "linen",
      name: "Linen Throw Cushion",
      category: "Home",
      price: 699,
      mrp: 1099,
      rating: 4.2,
      reviewCount: 33,
      popularity: 55,
      stock: 25,
      tags: [],
      description: "A 45 cm cushion cover in washed linen with a hidden zip.",
      note: "The cover feels soft and the zip is tucked away.",
      points: ["45 cm cover", "Removable insert", "Machine-wash cover"],
      c1: "#44403c",
      c2: "#e7e5e4",
    },
    {
      id: "glow",
      name: "GlowTheory Daily Lotion",
      category: "Beauty",
      price: 649,
      mrp: 999,
      rating: 4.6,
      reviewCount: 120,
      popularity: 89,
      stock: 2,
      tags: ["trending"],
      description: "A light daily lotion with a clean finish that sits well under the rest of a routine.",
      note: "A small amount is enough, and it does not feel heavy.",
      points: ["Daily lotion", "Fragrance-free", "Use in the morning"],
      c1: "#7c2d12",
      c2: "#fdba74",
    },
    {
      id: "dewdrop",
      name: "Dewdrop Face Mist",
      category: "Beauty",
      price: 399,
      mrp: 699,
      rating: 4.3,
      reviewCount: 72,
      popularity: 71,
      stock: 36,
      tags: [],
      description: "A fine mist for a quick refresh between classes.",
      note: "The spray is fine, not a heavy splash.",
      points: ["100 ml", "Rose water base", "Travel cap included"],
      c1: "#831843",
      c2: "#f9a8d4",
    },
    {
      id: "paperlane",
      name: "Paperlane Notebook Trio",
      category: "Books",
      price: 349,
      mrp: 599,
      rating: 4.5,
      reviewCount: 41,
      popularity: 58,
      stock: 50,
      tags: ["recommended"],
      description: "Three ruled notebooks with thick paper that handles gel pens.",
      note: "No show-through with my gel pen, which is all I wanted.",
      points: ["Set of three", "80 pages each", "Lay-flat binding"],
      c1: "#1e3a8a",
      c2: "#bfdbfe",
    },
    {
      id: "studystack",
      name: "StudyStack Weekly Planner",
      category: "Books",
      price: 449,
      mrp: 799,
      rating: 4.4,
      reviewCount: 38,
      popularity: 63,
      stock: 27,
      tags: [],
      description: "A 12-week planner with space for classes, tasks, and a short weekly review.",
      note: "The weekly layout is simple enough that I actually use it.",
      points: ["12 undated weeks", "Task and notes columns", "Soft cover"],
      c1: "#3f3f46",
      c2: "#fcd34d",
    },
  ];

  const categories = ["Electronics", "Fashion", "Home", "Beauty", "Sports", "Books"];

  const photos = {
    aeropulse: "images/products/aeropulse.jpg",
    orbit: "images/products/orbit.jpg",
    aurora: "images/products/aurora.jpg",
    novacase: "images/products/novacase.jpg",
    citystride: "images/products/citystride.jpg",
    pulsefit: "images/products/pulsefit.jpg",
    summit: "images/products/summit.jpg",
    silkline: "images/products/silkline.jpg",
    nimbus: "images/products/nimbus.jpg",
    trailpack: "images/products/trailpack.jpg",
    clarity: "images/products/clarity.jpg",
    lumendesk: "images/products/lumendesk.jpg",
    harbor: "images/products/harbor.jpg",
    botanica: "images/products/botanica.jpg",
    linen: "images/products/linen.jpg",
    glow: "images/products/glow.jpg",
    dewdrop: "images/products/dewdrop.jpg",
    paperlane: "images/products/paperlane.jpg",
    studystack: "images/products/studystack.jpg",
  };

  function formatMoney(value) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function discountOf(product) {
    return Math.round((1 - product.price / product.mrp) * 100);
  }

  function getProduct(id) {
    return products.find((product) => product.id === id);
  }

  function stockLabel(product) {
    if (product.stock <= 0) return "Out of stock";
    if (product.stock <= 5) return `Only ${product.stock} left`;
    return "In stock";
  }

  function stars(rating) {
    const full = Math.round(rating);
    let markup = "";
    for (let i = 1; i <= 5; i += 1) {
      markup += `<span class="star${i <= full ? " is-on" : ""}">★</span>`;
    }
    return `<span class="stars" aria-label="${rating} out of 5 stars">${markup}</span>`;
  }

  function art(product) {
    return `<img class="art" src="${photos[product.id]}" alt="${product.name}" />`;
  }

  function reviewsFor(product) {
    return [
      { name: "Ananya R.", rating: 5, text: product.note },
      {
        name: "Kabir S.",
        rating: 4,
        text: `Solid ${product.category.toLowerCase()} pick. The packaging was tidy and the price feels fair.`,
      },
    ];
  }

  function wished(id) {
    return window.ShopCart ? ShopCart.hasWish(id) : false;
  }

  function cardHTML(product) {
    if (!product) return "";
    const on = wished(product.id);
    const badge = product.tags.includes("bestseller")
      ? "Best seller"
      : product.tags.includes("trending")
        ? "Trending"
        : discountOf(product) >= 30
          ? "Sale"
          : "";
    return `<article class="product-card">
      <a class="product-media" href="product-details.html?id=${product.id}">${art(product)}</a>
      ${badge ? `<span class="badge">${badge}</span>` : ""}
      <button class="wish${on ? " is-on" : ""}" type="button" data-wish="${product.id}" aria-pressed="${on}" aria-label="Save ${product.name} to wishlist">${on ? "♥" : "♡"}</button>
      <div class="product-body">
        <p class="kicker">${product.category}</p>
        <h3><a href="product-details.html?id=${product.id}">${product.name}</a></h3>
        <p class="rating-row">${stars(product.rating)} <span>${product.rating} · ${product.reviewCount}</span></p>
        <p class="price-row"><strong>${formatMoney(product.price)}</strong> <s>${formatMoney(product.mrp)}</s> <span class="off">${discountOf(product)}% off</span></p>
        <div class="card-actions">
          <button class="btn btn-primary" type="button" data-add="${product.id}">Add to Cart</button>
          <button class="btn btn-ghost" type="button" data-quick="${product.id}">Quick view</button>
        </div>
      </div>
    </article>`;
  }

  function detailHTML(product) {
    const on = wished(product.id);
    const low = product.stock <= 5 ? " is-low" : "";
    return `<div class="detail">
      <div class="detail-media">${art(product)}</div>
      <div class="detail-copy">
        <p class="kicker">${product.category}</p>
        <h1>${product.name}</h1>
        <p class="rating-row">${stars(product.rating)} <span>${product.rating} · ${product.reviewCount} reviews</span></p>
        <p class="price-row price-row--lg"><strong>${formatMoney(product.price)}</strong> <s>${formatMoney(product.mrp)}</s> <span class="off">${discountOf(product)}% off</span></p>
        <p>${product.description}</p>
        <p class="stock${low}">${stockLabel(product)}</p>
        <ul class="points">${product.points.map((point) => `<li>${point}</li>`).join("")}</ul>
        <div class="qty-control">
          <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
          <label class="sr-only" for="qty">Quantity</label>
          <input id="qty" type="number" min="1" max="${Math.max(product.stock, 1)}" value="1" />
          <button type="button" data-step="1" aria-label="Increase quantity">+</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" type="button" data-add="${product.id}" data-use-qty="true">Add to Cart</button>
          <button class="btn btn-navy" type="button" data-buy="${product.id}">Buy Now</button>
          <button class="btn btn-ghost wish-inline${on ? " is-on" : ""}" type="button" data-wish="${product.id}" aria-pressed="${on}">${on ? "Saved" : "Wishlist"}</button>
        </div>
      </div>
    </div>
    <section class="reviews">
      <h2>Ratings and reviews</h2>
      <div class="review-list">
        ${reviewsFor(product)
          .map(
            (review) => `<article class="review">
              <div><strong>${review.name}</strong> ${stars(review.rating)}</div>
              <p>${review.text}</p>
            </article>`
          )
          .join("")}
      </div>
    </section>`;
  }

  return {
    products,
    categories,
    formatMoney,
    discountOf,
    getProduct,
    stockLabel,
    stars,
    cardHTML,
    detailHTML,
    art,
  };
})();
