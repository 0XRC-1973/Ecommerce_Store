import { auth, googleProvider, API_BASE_URL } from "./firebase-config.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const tabLogin = document.getElementById("tab-login");
const tabSignup = document.getElementById("tab-signup");
const nameGroup = document.getElementById("name-group");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const submitBtn = document.getElementById("submit-btn");
const googleBtn = document.getElementById("google-btn");
const statusMsg = document.getElementById("status-msg");
const authForm = document.getElementById("auth-form");

let isSignup = false;

// Toggle Sign In / Sign Up tabs
tabLogin.addEventListener("click", () => {
  isSignup = false;
  tabLogin.classList.add("active");
  tabSignup.classList.remove("active");
  nameGroup.classList.add("hidden");
  submitBtn.textContent = "Sign In";
  statusMsg.textContent = "";
});

tabSignup.addEventListener("click", () => {
  isSignup = true;
  tabSignup.classList.add("active");
  tabLogin.classList.remove("active");
  nameGroup.classList.remove("hidden");
  submitBtn.textContent = "Create Account";
  statusMsg.textContent = "";
});

// Password visibility eye-toggle
togglePassword.addEventListener("click", () => {
  const isPass = passwordInput.type === "password";
  passwordInput.type = isPass ? "text" : "password";
  togglePassword.textContent = isPass ? "🙈" : "👁️";
});

// Sync user to PostgreSQL backend
async function syncUserToDB(user) {
  try {
    await fetch(`${API_BASE_URL}/users/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firebase_uid: user.uid,
        name: user.displayName || nameInput.value.trim() || "User",
        email: user.email,
        avatar_url: user.photoURL || ""
      })
    });
  } catch (err) {
    console.error("DB sync failed:", err);
  }
}

function showStatus(msg, type) {
  statusMsg.textContent = msg;
  statusMsg.className = `status-msg ${type}`;
}

// Email/Password Submit
authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  try {
    showStatus("Please wait...", "success");
    let userCred;

    if (isSignup) {
      userCred = await createUserWithEmailAndPassword(auth, email, password);
      if (nameInput.value.trim()) {
        await updateProfile(userCred.user, { displayName: nameInput.value.trim() });
      }
    } else {
      userCred = await signInWithEmailAndPassword(auth, email, password);
    }

    await syncUserToDB(userCred.user);
    showStatus("Login successful! Redirecting...", "success");
    setTimeout(() => (window.location.href = "index.html"), 800);
  } catch (err) {
    showStatus(err.message.replace("Firebase: ", ""), "error");
  }
});

// Google Sign-In
googleBtn.addEventListener("click", async () => {
  try {
    showStatus("Connecting with Google...", "success");
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserToDB(result.user);
    showStatus("Google Sign-In successful! Redirecting...", "success");
    setTimeout(() => (window.location.href = "index.html"), 800);
  } catch (err) {
    showStatus(err.message.replace("Firebase: ", ""), "error");
  }
});

// If already logged in, redirect to store
onAuthStateChanged(auth, (user) => {
  if (user && window.location.pathname.includes("login.html")) {
    // Comment out if you want to stay on login page during testing
    // window.location.href = "index.html";
  }
});