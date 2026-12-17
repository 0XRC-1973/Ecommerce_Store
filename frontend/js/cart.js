import { auth, API_BASE_URL } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const addressInput = document.getElementById("address");
const openPayModalBtn = document.getElementById("open-pay-modal-btn");
const orderStatus = document.getElementById("order-status");
const ordersListEl = document.getElementById("orders-list");
const userInfoEl = document.getElementById("user-info");

// Payment Modal Elements
const paymentModal = document.getElementById("payment-modal");
const closePayModalBtn = document.getElementById("close-pay-modal");
const modalPayAmount = document.getElementById("modal-pay-amount");
const confirmPayBtn = document.getElementById("confirm-pay-btn");
const payModalStatus = document.getElementById("pay-modal-status");

let currentUser = null;
let selectedMethod = "UPI";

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
  saveCart(cart.filter((i) => i.qty > 0));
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
          <span style="color: var(--success); font-weight:700;">${o.status}</span>
        </div>
        <p style="font-size:0.86rem; color: var(--text-muted); margin-bottom:6px;">Address: ${o.shipping_address}</p>
        <p style="font-size:0.86rem; color: var(--text-muted); margin-bottom:6px;">
          Payment: <strong>${o.payment_method || "COD"}</strong> ${o.payment_id ? `• TXN: <code>${o.payment_id}</code>` : ""}
        </p>
        <p style="font-size:0.95rem;">Total: <strong style="color: var(--accent);">₹${Number(o.total_amount).toLocaleString("en-IN")}</strong> • Items: ${o.items.length}</p>
      </div>
    `
      )
      .join("");
  } catch (err) {
    ordersListEl.innerHTML = `<p style="color: var(--danger);">Could not load orders.</p>`;
  }
}

// Switch Payment Tabs
document.querySelectorAll(".pay-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".pay-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    selectedMethod = tab.dataset.method;

    ["UPI", "Card", "COD"].forEach((m) => {
      document.getElementById(`pay-section-${m}`).classList.toggle("hidden", m !== selectedMethod);
    });
    confirmPayBtn.textContent = selectedMethod === "COD" ? "Confirm COD Order" : "Pay Now";
    payModalStatus.textContent = "";
  });
});

// Open Payment Modal
openPayModalBtn.addEventListener("click", () => {
  if (!currentUser) {
    alert("Please login first to place an order.");
    window.location.href = "login.html";
    return;
  }
  const cart = getCart();
  const address = addressInput.value.trim();
  if (cart.length === 0) return alert("Your cart is empty!");
  if (!address) return alert("Please enter a shipping address.");

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  modalPayAmount.textContent = `₹${total.toLocaleString("en-IN")}`;
  payModalStatus.textContent = "";
  paymentModal.classList.remove("hidden");
});

closePayModalBtn.addEventListener("click", () => paymentModal.classList.add("hidden"));

// Confirm Payment & Place Order
confirmPayBtn.addEventListener("click", async () => {
  // Basic validation
  if (selectedMethod === "UPI") {
    const upi = document.getElementById("upi-id").value.trim();
    if (!upi.includes("@")) {
      payModalStatus.textContent = "Please enter a valid UPI ID (e.g. name@upi)";
      payModalStatus.className = "status-msg error";
      return;
    }
  } else if (selectedMethod === "Card") {
    const card = document.getElementById("card-num").value.replace(/\s/g, "");
    const exp = document.getElementById("card-exp").value.trim();
    const cvv = document.getElementById("card-cvv").value.trim();
    if (card.length < 12 || !exp || cvv.length < 3) {
      payModalStatus.textContent = "Please enter valid Card Number, Expiry, and CVV.";
      payModalStatus.className = "status-msg error";
      return;
    }
  }

  confirmPayBtn.disabled = true;
  payModalStatus.textContent = selectedMethod === "COD" ? "Confirming order..." : "Processing secure payment...";
  payModalStatus.className = "status-msg success";

  // Simulate 1.5s gateway processing
  setTimeout(async () => {
    const cart = getCart();
    const total_amount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const payment_id = `${selectedMethod.toUpperCase()}_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_uid: currentUser.uid,
          total_amount,
          shipping_address: addressInput.value.trim(),
          items: cart,
          payment_method: selectedMethod,
          payment_id
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order failed");

      payModalStatus.textContent = `✅ Payment Successful! TXN: ${payment_id}`;
      setTimeout(() => {
        paymentModal.classList.add("hidden");
        confirmPayBtn.disabled = false;
        localStorage.removeItem("codealpha_cart");
        renderCart();
        loadOrders(currentUser.uid);
        orderStatus.textContent = `Order #${data.order.id} confirmed via ${selectedMethod}!`;
        orderStatus.className = "status-msg success";
      }, 900);
    } catch (err) {
      confirmPayBtn.disabled = false;
      payModalStatus.textContent = err.message;
      payModalStatus.className = "status-msg error";
    }
  }, 1500);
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

const savedLocation = localStorage.getItem("codealpha_location");
if (savedLocation && !addressInput.value) {
  addressInput.value = savedLocation;
}