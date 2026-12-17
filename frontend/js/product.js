import { API_BASE_URL } from "./firebase-config.js";

const detailEl = document.getElementById("product-detail");
const cartCountEl = document.getElementById("cart-count");

function updateBadge() {
  const cart = JSON.parse(localStorage.getItem("codealpha_cart") || "[]");
  cartCountEl.textContent = cart.reduce((s, i) => s + i.qty, 0);
}

async function loadProduct() {
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    detailEl.innerHTML = "<p>Invalid product ID.</p>";
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/products/${id}`);
    if (!res.ok) throw new Error("Product not found");
    const p = await res.json();

    detailEl.innerHTML = `
      <div class="detail-grid">
        <img src="${p.image_url}" alt="${p.name}" class="detail-img" />
        <div>
          <span class="product-cat">${p.category}</span>
          <h1 style="margin: 8px 0 12px;">${p.name}</h1>
          <h2 style="color: var(--accent); margin-bottom: 16px;">₹${Number(p.price).toLocaleString("en-IN")}</h2>
          <p style="color: var(--text-muted); line-height: 1.6; margin-bottom: 20px;">${p.description}</p>
          <p style="margin-bottom: 20px; font-size: 0.9rem;">In Stock: <strong>${p.stock} units</strong></p>
          <button class="btn-primary" id="add-detail-btn" style="max-width: 240px;">Add to Cart</button>
        </div>
      </div>
    `;

    document.getElementById("add-detail-btn").addEventListener("click", () => {
      const cart = JSON.parse(localStorage.getItem("codealpha_cart") || "[]");
      const existing = cart.find((i) => i.id === p.id);
      if (existing) existing.qty += 1;
      else cart.push({ id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url, qty: 1 });
      localStorage.setItem("codealpha_cart", JSON.stringify(cart));
      updateBadge();
      alert(`${p.name} added to cart!`);
    });
  } catch (err) {
    detailEl.innerHTML = `<p style="color: var(--danger);">${err.message}</p>`;
  }
}

updateBadge();
loadProduct();