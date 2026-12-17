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
const upiQrImg = document.getElementById("upi-qr-img");
const confirmPayBtn = document.getElementById("confirm-pay-btn");
const payModalStatus = document.getElementById("pay-modal-status");

// Tracking Modal Elements
const trackingModal = document.getElementById("tracking-modal");
const closeTrackModalBtn = document.getElementById("close-track-modal");
const trackOrderTitle = document.getElementById("track-order-title");
const trackEtaText = document.getElementById("track-eta-text");
const trackAddressBadge = document.getElementById("track-address-badge");

let currentUser = null;
let selectedMethod = "UPI";
let mapInstance = null;
let trackingTimer = null;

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
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <strong>Order #${o.id}</strong>
          <span style="color: var(--success); font-weight:700;">${o.status}</span>
        </div>
        <p style="font-size:0.86rem; color: var(--text-muted); margin-bottom:6px;">Address: ${o.shipping_address}</p>
        <p style="font-size:0.86rem; color: var(--text-muted); margin-bottom:10px;">
          Payment: <strong>${o.payment_method || "COD"}</strong> ${o.payment_id ? `• TXN: <code>${o.payment_id}</code>` : ""}
        </p>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <p style="font-size:0.95rem;">Total: <strong style="color: var(--accent);">₹${Number(o.total_amount).toLocaleString("en-IN")}</strong> • Items: ${o.items.length}</p>
          <button class="btn-outline" onclick="openLiveTracking(${o.id}, '${o.shipping_address.replace(/'/g, "\\'")}')">
            📍 Track Live on Map
          </button>
        </div>
      </div>
    `
      )
      .join("");
  } catch (err) {
    ordersListEl.innerHTML = `<p style="color: var(--danger);">Could not load orders.</p>`;
  }
}

// === LIVE DELIVERY TRACKING WITH LEAFLET MAP ===
window.openLiveTracking = (orderId, address) => {
  trackOrderTitle.textContent = `🛵 Tracking Order #${orderId}`;
  trackAddressBadge.textContent = `📍 ${address}`;
  trackingModal.classList.remove("hidden");

  if (trackingTimer) clearInterval(trackingTimer);

  // Get user's real GPS or fallback to Delhi/NCR coords
  const startMap = (destLat, destLng) => {
    // Store hub ~2km away from destination
    const storeLat = destLat - 0.014;
    const storeLng = destLng - 0.016;

    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }

    mapInstance = L.map("tracking-map").setView([(storeLat + destLat) / 2, (storeLng + destLng) / 2], 14);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap"
    }).addTo(mapInstance);

    const storeIcon = L.divIcon({ html: '<div style="font-size:24px;">🏪</div>', className: "", iconSize: [28, 28] });
    const homeIcon = L.divIcon({ html: '<div style="font-size:24px;">🏠</div>', className: "", iconSize: [28, 28] });
    const riderIcon = L.divIcon({ html: '<div style="font-size:26px;">🛵</div>', className: "", iconSize: [30, 30] });

    L.marker([storeLat, storeLng], { icon: storeIcon }).addTo(mapInstance).bindPopup("CodeAlphaMart Dark Store");
    L.marker([destLat, destLng], { icon: homeIcon }).addTo(mapInstance).bindPopup("Your Delivery Location");

    // Dashed route line
    L.polyline(
      [
        [storeLat, storeLng],
        [destLat, destLng]
      ],
      { color: "#0891b2", weight: 4, dashArray: "8, 8" }
    ).addTo(mapInstance);

    const riderMarker = L.marker([storeLat, storeLng], { icon: riderIcon }).addTo(mapInstance);

    // Fix map rendering inside modal
    setTimeout(() => mapInstance.invalidateSize(), 200);

    // Animate rider smoothly from 0% to 100%
    let progress = 0;
    const updateSteps = (p) => {
      document.getElementById("step-1").classList.add("active");
      document.getElementById("step-2").classList.toggle("active", p >= 0.15);
      document.getElementById("step-3").classList.toggle("active", p >= 0.35);
      document.getElementById("step-4").classList.toggle("active", p >= 1);
    };

    updateSteps(0);
    trackEtaText.textContent = "Order Confirmed • Arriving in 10 mins";

    trackingTimer = setInterval(() => {
      progress += 0.05;
      if (progress >= 1) {
        progress = 1;
        clearInterval(trackingTimer);
        trackEtaText.textContent = "✅ Order Delivered at your doorstep!";
      } else {
        const minsLeft = Math.max(1, Math.ceil((1 - progress) * 10));
        trackEtaText.textContent = `Rider is on the way • Arriving in ${minsLeft} mins`;
      }

      const curLat = storeLat + (destLat - storeLat) * progress;
      const curLng = storeLng + (destLng - storeLng) * progress;
      riderMarker.setLatLng([curLat, curLng]);
      updateSteps(progress);
    }, 1000);
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => startMap(pos.coords.latitude, pos.coords.longitude),
      () => startMap(28.628, 77.295) // Default Delhi coords if GPS denied
    );
  } else {
    startMap(28.628, 77.295);
  }
};

closeTrackModalBtn.addEventListener("click", () => {
  trackingModal.classList.add("hidden");
  if (trackingTimer) clearInterval(trackingTimer);
});

// === PAYMENT GATEWAY TABS & QR ===
document.querySelectorAll(".pay-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".pay-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    selectedMethod = tab.dataset.method;

    ["UPI", "Card", "COD"].forEach((m) => {
      document.getElementById(`pay-section-${m}`).classList.toggle("hidden", m !== selectedMethod);
    });
    confirmPayBtn.textContent = selectedMethod === "COD" ? "Confirm COD Order" : "I Have Paid / Pay Now";
    payModalStatus.textContent = "";
  });
});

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

  // Generate Dynamic Scannable UPI QR Code with exact amount
  const upiUri = `upi://pay?pa=codealphamart@upi&pn=CodeAlphaMart&am=${total}&cu=INR`;
  upiQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiUri)}`;

  payModalStatus.textContent = "";
  paymentModal.classList.remove("hidden");
});

closePayModalBtn.addEventListener("click", () => paymentModal.classList.add("hidden"));

confirmPayBtn.addEventListener("click", async () => {
  if (selectedMethod === "Card") {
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
  payModalStatus.textContent = selectedMethod === "COD" ? "Confirming order..." : "Verifying payment...";
  payModalStatus.className = "status-msg success";

  setTimeout(async () => {
    const cart = getCart();
    const total_amount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const payment_id = `${selectedMethod.toUpperCase()}_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    const shippingAddr = addressInput.value.trim();

    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_uid: currentUser.uid,
          total_amount,
          shipping_address: shippingAddr,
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

        // Automatically open Live Map Tracking after order placement!
        openLiveTracking(data.order.id, shippingAddr);
      }, 900);
    } catch (err) {
      confirmPayBtn.disabled = false;
      payModalStatus.textContent = err.message;
      payModalStatus.className = "status-msg error";
    }
  }, 1400);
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