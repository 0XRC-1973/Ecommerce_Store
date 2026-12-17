import { auth, API_BASE_URL } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const addressInput = document.getElementById("address");
const placeOrderBtn = document.getElementById("place-order-btn");
const orderStatus = document.getElementById("order-status");
const ordersListEl = document.getElementById("orders-list");
const userInfoEl = document.getElementById("user-info");

let currentUser = null;

function getCart() {
  return JSON.parse(localStorage.getItem("codealpha_cart") || "[]");
}

function saveCart(cart) {
  localStorage.setItem("codealpha_cart", JSON.stringify(cart));
  renderCart();
}

window.changeQty = (id, delta) => {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (!item) return;
  item.qty += delta;
  const updated = cart.filter((i) => i.qty > 0);
  saveCart(updated);
};

function renderCart() {
  const cart = getCart();
  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p style="color: var(--text-muted);">Your cart is empty. <a href="index.html" style="color: var(--accent);">Browse products</a></p>`;
    cartTotalEl.textContent = "₹0";
    return;
  }

  let total = 0;
  cartItemsEl.innerHTML = cart
    .map((item) => {
      total += item.price * item.qty;
      return `
      <div class="cart-item">
        <img src="${item.image_url}" alt="${item.name}" />
        <div style="flex:1;">
          <h4>${item.name}</h4>
          <p style="color: var(--accent); font-weight:600;">₹${item.price.toLocaleString("en-IN")}</p>
          <div class="qty-controls">
            <button class="qty-btn" onclick="changeQty(${item.id}, -1)">-</button>
            <span>${item.qty}</span>
            <button class="qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
          </div>
        </div>
        <strong>₹${(item.price * item.qty).toLocaleString("en-IN")}</strong>
      </div>
    `;
    })
    .join("");

  cartTotalEl.textContent = `₹${total.toLocaleString("en-IN")}`;
}

async function loadOrders(uid) {
  try {
    const res = await fetch(`${API_BASE_URL}/orders/user/${uid}`);
    const orders = await res.json();
    if (orders.length === 0) {
      ordersListEl.innerHTML = "<p>No orders placed yet.</p>";
      return;
    }

    ordersListEl.innerHTML = orders
      .map(
        (o) => `
      <div class="order-card">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
          <strong>Order #${o.id}</strong>
          <span style="color: var(--success); font-weight:600;">${o.status}</span>
        </div>
        <p style="font-size:0.9rem; color: var(--text-muted); margin-bottom:6px;">Address: ${o.shipping_address}</p>
        <p style="font-size:0.95rem;">Total: <strong style="color: var(--accent);">₹${Number(o.total_amount).toLocaleString("en-IN")}</strong> • Items: ${o.items.length}</p>
      </div>
    `
      )
      .join("");
  } catch (err) {
    ordersListEl.innerHTML = `<p style="color: var(--danger);">Could not load orders.</p>`;
  }
}

placeOrderBtn.addEventListener("click", async () => {
  if (!currentUser) {
    alert("Please login first to place an order.");
    window.location.href = "login.html";
    return;
  }

  const cart = getCart();
  const address = addressInput.value.trim();
  if (cart.length === 0) return alert("Your cart is empty!");
  if (!address) return alert("Please enter a shipping address.");

  const total_amount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  try {
    orderStatus.textContent = "Placing order...";
    orderStatus.className = "status-msg success";

    const res = await fetch(`${API_BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_uid: currentUser.uid,
        total_amount,
        shipping_address: address,
        items: cart
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Order failed");

    localStorage.removeItem("codealpha_cart");
    addressInput.value = "";
    renderCart();
    loadOrders(currentUser.uid);
    orderStatus.textContent = `Order #${data.order.id} placed successfully!`;
  } catch (err) {
    orderStatus.textContent = err.message;
    orderStatus.className = "status-msg error";
  }
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (user) {
    userInfoEl.textContent = user.displayName || user.email;
    loadOrders(user.uid);
  } else {
    ordersListEl.innerHTML = `<p>Please <a href="login.html" style="color: var(--accent);">login</a> to view your orders.</p>`;
  }
});

renderCart();