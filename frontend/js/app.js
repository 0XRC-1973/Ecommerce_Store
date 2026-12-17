import { auth, API_BASE_URL } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const productGrid = document.getElementById("product-grid");
const searchInput = document.getElementById("search-input");
const categoryPills = document.getElementById("category-pills");
const cartSummaryText = document.getElementById("cart-summary-text");
const userInfoEl = document.getElementById("user-info");
const authBtn = document.getElementById("auth-btn");
const loadMoreBtn = document.getElementById("load-more-btn");

// Location elements
const navLocationText = document.getElementById("nav-location-text");
const locationModal = document.getElementById("location-modal");
const openLocationBtn = document.getElementById("open-location-modal");
const closeLocationBtn = document.getElementById("close-location-modal");
const detectGpsBtn = document.getElementById("detect-gps-btn");
const manualLocationInput = document.getElementById("manual-location-input");
const saveManualBtn = document.getElementById("save-manual-location");
const locationStatus = document.getElementById("location-status");

let selectedCategory = "All";
let allProductsCache = [];
let visibleCount = 24;

// === 1. LIVE LOCATION DETECTION (BLINKIT STYLE) ===
function setSavedLocation(addr) {
  localStorage.setItem("codealpha_location", addr);
  navLocationText.textContent = `${addr} ▾`;
}

async function detectGPSLocation() {
  if (!navigator.geolocation) {
    locationStatus.textContent = "Geolocation is not supported by your browser.";
    locationStatus.className = "status-msg error";
    return;
  }

  locationStatus.textContent = "Fetching your GPS location...";
  locationStatus.className = "status-msg success";
  navLocationText.textContent = "Detecting... ▾";

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
        );
        const data = await res.json();
        const a = data.address || {};
        const area = a.suburb || a.neighbourhood || a.road || a.city_district || "";
        const city = a.city || a.town || a.state_district || a.state || "";
        const pin = a.postcode || "";
        const formatted = [area, city, pin].filter(Boolean).join(", ") || "Location Detected";

        setSavedLocation(formatted);
        locationStatus.textContent = `Detected: ${formatted}`;
        setTimeout(() => locationModal.classList.add("hidden"), 700);
      } catch (err) {
        setSavedLocation(`${latitude.toFixed(3)}, ${longitude.toFixed(3)}`);
        locationModal.classList.add("hidden");
      }
    },
    () => {
      const fallback = localStorage.getItem("codealpha_location") || "Select Location";
      navLocationText.textContent = `${fallback} ▾`;
      locationStatus.textContent = "Location permission denied. Please enter manually.";
      locationStatus.className = "status-msg error";
    }
  );
}

openLocationBtn.addEventListener("click", () => {
  locationStatus.textContent = "";
  manualLocationInput.value = localStorage.getItem("codealpha_location") || "";
  locationModal.classList.remove("hidden");
});

closeLocationBtn.addEventListener("click", () => locationModal.classList.add("hidden"));
detectGpsBtn.addEventListener("click", detectGPSLocation);

saveManualBtn.addEventListener("click", () => {
  const val = manualLocationInput.value.trim();
  if (!val) return;
  setSavedLocation(val);
  locationModal.classList.add("hidden");
});

const existingLoc = localStorage.getItem("codealpha_location");
if (existingLoc) {
  navLocationText.textContent = `${existingLoc} ▾`;
} else {
  detectGPSLocation();
}

// === 2. AUTH & NAVBAR PROFILE ===
onAuthStateChanged(auth, async (user) => {
  if (user) {
    let displayName = user.displayName || user.email.split("@")[0];
    let avatarUrl = user.photoURL || "";

    try {
      const res = await fetch(`${API_BASE_URL}/users/${user.uid}`);
      if (res.ok) {
        const dbUser = await res.json();
        if (dbUser.name) displayName = dbUser.name;
        if (dbUser.avatar_url) avatarUrl = dbUser.avatar_url;
      }
    } catch (e) {}

    const avatarImg = avatarUrl
      ? `<img src="${avatarUrl}" class="user-avatar" alt="avatar" />`
      : `<img src="https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=0891b2&color=fff" class="user-avatar" alt="avatar" />`;

    userInfoEl.innerHTML = `<a href="profile.html" class="user-pill-link">${avatarImg}<span>${displayName}</span></a>`;
    authBtn.textContent = "Logout";
    authBtn.onclick = async () => {
      await signOut(auth);
      window.location.href = "login.html";
    };
  } else {
    userInfoEl.innerHTML = "";
    authBtn.textContent = "Login";
    authBtn.onclick = () => (window.location.href = "login.html");
  }
});

// === 3. BLINKIT-STYLE CART & STEPPER ===
function getCart() {
  return JSON.parse(localStorage.getItem("codealpha_cart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("codealpha_cart", JSON.stringify(cart));
  updateCartNavbar();
  renderProducts(allProductsCache);
}

function updateCartNavbar() {
  const cart = getCart();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  if (count === 0) {
    cartSummaryText.textContent = "My Cart";
  } else {
    cartSummaryText.textContent = `${count} items • ₹${total.toLocaleString("en-IN")}`;
  }
}

window.updateItemQty = (id, delta) => {
  const cart = getCart();
  const existing = cart.find((i) => i.id === id);

  if (existing) {
    existing.qty += delta;
    saveCart(cart.filter((i) => i.qty > 0));
  } else if (delta > 0) {
    const prod = allProductsCache.find((p) => p.id === id);
    if (!prod) return;
    cart.push({
      id: prod.id,
      name: prod.name,
      price: Number(prod.price),
      image_url: prod.image_url,
      qty: 1
    });
    saveCart(cart);
  }
};

// === 4. RENDER PRODUCTS WITH LOAD MORE PAGINATION ===
function renderProducts(products) {
  const cart = getCart();

  if (products.length === 0) {
    productGrid.innerHTML = `<p style="color: var(--text-muted);">No products found.</p>`;
    if (loadMoreBtn) loadMoreBtn.classList.add("hidden");
    return;
  }

  const visibleProducts = products.slice(0, visibleCount);

  productGrid.innerHTML = visibleProducts
    .map((p) => {
      const price = Number(p.price);
      const mrp = Math.round(price * 1.25);
      const cartItem = cart.find((i) => i.id === p.id);

      const actionBtn = cartItem
        ? `<div class="stepper-blinkit">
             <button onclick="updateItemQty(${p.id}, -1)">−</button>
             <span>${cartItem.qty}</span>
             <button onclick="updateItemQty(${p.id}, 1)">+</button>
           </div>`
        : `<button class="add-btn-blinkit" onclick="updateItemQty(${p.id}, 1)">ADD</button>`;

      return `
      <div class="product-card">
        <div class="img-wrap">
          <span class="discount-badge">20% OFF</span>
          <span class="eta-badge">⚡ 10 MINS</span>
          <img src="${p.image_url}" alt="${p.name}" class="product-img" onclick="location.href='product.html?id=${p.id}'" />
        </div>
        <div class="product-info">
          <span class="product-cat">${p.category}</span>
          <h3 class="product-title" onclick="location.href='product.html?id=${p.id}'">${p.name}</h3>
          <div class="price-row">
            <div class="price-stack">
              <strong style="font-size:1.15rem;">₹${price.toLocaleString("en-IN")}</strong>
              <span class="mrp-strike">₹${mrp.toLocaleString("en-IN")}</span>
            </div>
            ${actionBtn}
          </div>
        </div>
      </div>
    `;
    })
    .join("");

  if (loadMoreBtn) {
    if (visibleCount < products.length) {
      loadMoreBtn.classList.remove("hidden");
      loadMoreBtn.textContent = `Load More (${products.length - visibleCount} remaining) ↓`;
    } else {
      loadMoreBtn.classList.add("hidden");
    }
  }
}

async function loadProducts() {
  const search = searchInput.value.trim();
  const params = new URLSearchParams();
  if (selectedCategory !== "All") params.append("category", selectedCategory);
  if (search) params.append("search", search);

  try {
    const res = await fetch(`${API_BASE_URL}/products?${params.toString()}`);
    allProductsCache = await res.json();
    visibleCount = 24;
    renderProducts(allProductsCache);
  } catch (err) {
    productGrid.innerHTML = `<p style="color: var(--danger);">Failed to load products. Make sure backend is running.</p>`;
  }
}

categoryPills.addEventListener("click", (e) => {
  if (!e.target.classList.contains("pill-btn")) return;
  document.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
  e.target.classList.add("active");
  selectedCategory = e.target.dataset.cat;
  loadProducts();
});

searchInput.addEventListener("input", () => loadProducts());

if (loadMoreBtn) {
  loadMoreBtn.addEventListener("click", () => {
    visibleCount += 24;
    renderProducts(allProductsCache);
  });
}

updateCartNavbar();
loadProducts();