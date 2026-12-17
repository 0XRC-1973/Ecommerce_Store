import { auth, API_BASE_URL } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const productGrid = document.getElementById("product-grid");
const searchInput = document.getElementById("search-input");
const categoryPills = document.getElementById("category-pills");
const cartCountEl = document.getElementById("cart-count");
const userInfoEl = document.getElementById("user-info");
const authBtn = document.getElementById("auth-btn");

let selectedCategory = "All";

// Auth state in Navbar
onAuthStateChanged(auth, (user) => {
  if (user) {
    const avatar = user.photoURL
      ? `<img src="${user.photoURL}" class="user-avatar" alt="avatar" />`
      : "";
    userInfoEl.innerHTML = `${avatar}<span>${user.displayName || user.email.split("@")[0]}</span>`;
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

// Cart helper
export function getCart() {
  return JSON.parse(localStorage.getItem("codealpha_cart") || "[]");
}

export function saveCart(cart) {
  localStorage.setItem("codealpha_cart", JSON.stringify(cart));
  updateCartBadge();
}

export function updateCartBadge() {
  const cart = getCart();
  const total = cart.reduce((sum, item) => sum + item.qty, 0);
  if (cartCountEl) cartCountEl.textContent = total;
}

window.addToCart = (product) => {
  const cart = getCart();
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart(cart);
  alert(`${product.name} added to cart!`);
};

// Fetch & render products
async function loadProducts() {
  const search = searchInput.value.trim();
  const params = new URLSearchParams();
  if (selectedCategory !== "All") params.append("category", selectedCategory);
  if (search) params.append("search", search);

  try {
    const res = await fetch(`${API_BASE_URL}/products?${params.toString()}`);
    const products = await res.json();

    if (products.length === 0) {
      productGrid.innerHTML = `<p style="color: var(--text-muted);">No products found.</p>`;
      return;
    }

    productGrid.innerHTML = products
      .map(
        (p) => `
      <div class="product-card">
        <img src="${p.image_url}" alt="${p.name}" class="product-img" onclick="location.href='product.html?id=${p.id}'" />
        <div class="product-info">
          <span class="product-cat">${p.category}</span>
          <h3 class="product-title" onclick="location.href='product.html?id=${p.id}'">${p.name}</h3>
          <div class="product-price">₹${Number(p.price).toLocaleString("en-IN")}</div>
          <div class="card-actions">
            <a href="product.html?id=${p.id}" class="btn-outline">Details</a>
            <button class="btn-primary" style="margin-top:0;" onclick='addToCart(${JSON.stringify({
              id: p.id,
              name: p.name,
              price: Number(p.price),
              image_url: p.image_url
            })})'>Add to Cart</button>
          </div>
        </div>
      </div>
    `
      )
      .join("");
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

updateCartBadge();
loadProducts();