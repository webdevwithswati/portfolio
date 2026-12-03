/* Update these with your real details before sharing the site. */
const SITE = {
  email: "shawsswati@gmail.com",
  phone: "9883826598",
  github: "https://github.com/webdevwithswati",
  linkedin: "https://www.linkedin.com/in/swati-sah-392b00370",
};

const themeToggle = document.getElementById("theme-toggle");
const menuToggle = document.getElementById("menu-toggle");
const nav = document.querySelector(".nav");
const toTop = document.getElementById("to-top");
const form = document.getElementById("contact-form");
const statusEl = document.getElementById("form-status");

function applyLinks() {
  document.querySelectorAll(".js-github").forEach((el) => {
    el.href = SITE.github || "#contact";
    if (SITE.github && el.classList.contains("btn")) el.textContent = "GitHub Code";
  });
  document.querySelectorAll(".js-linkedin").forEach((el) => {
    el.href = SITE.linkedin || "#contact";
    if (SITE.linkedin && !el.classList.contains("btn")) el.textContent = "LinkedIn";
  });
  document.querySelectorAll(".js-email-link").forEach((el) => {
    if (SITE.email) {
      el.href = `mailto:${SITE.email}`;
      el.textContent = SITE.email;
    }
  });
  document.querySelectorAll(".js-phone-link").forEach((el) => {
    if (SITE.phone) {
      el.href = `tel:+91${SITE.phone}`;
      el.textContent = SITE.phone;
    }
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("theme", theme);
}

const savedTheme = localStorage.getItem("theme");
applyTheme(savedTheme || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  applyTheme(next);
});

menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll('.nav__links a').forEach((link) => {
  link.addEventListener("click", () => nav.classList.remove("is-open"));
});

const sections = [...document.querySelectorAll("section[id]")];
const navLinks = [...document.querySelectorAll(".nav__links a")];

function syncActiveNav() {
  const y = window.scrollY + 120;
  let current = "home";
  sections.forEach((section) => {
    if (y >= section.offsetTop) current = section.id;
  });
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === `#${current}`);
  });
  toTop.classList.toggle("is-visible", window.scrollY > 500);
}

window.addEventListener("scroll", syncActiveNav, { passive: true });
syncActiveNav();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.name || !data.email || !data.message) {
    statusEl.textContent = "Please fill in your name, email, and message.";
    return;
  }

  if (SITE.email) {
    const subject = encodeURIComponent(`Portfolio message from ${data.name}`);
    const body = encodeURIComponent(`${data.message}\n\nFrom: ${data.name} <${data.email}>`);
    window.location.href = `mailto:${SITE.email}?subject=${subject}&body=${body}`;
    statusEl.textContent = "Opening your email app…";
  } else {
    statusEl.textContent =
      "Message ready. Add your email in js/script.js so this form can reach you. For now, it stays on this page.";
  }
  form.reset();
});

applyLinks();

const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

window.setTimeout(() => {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}, 1200);
