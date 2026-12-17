import { auth, API_BASE_URL } from "./firebase-config.js";
import { onAuthStateChanged, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const avatarPreview = document.getElementById("avatar-preview");
const avatarInput = document.getElementById("avatar-input");
const profileHeading = document.getElementById("profile-heading");
const profileEmailSub = document.getElementById("profile-email-sub");
const displayNameInput = document.getElementById("display-name");
const emailReadonly = document.getElementById("email-readonly");
const profileForm = document.getElementById("profile-form");
const profileStatus = document.getElementById("profile-status");
const logoutBtn = document.getElementById("logout-btn");

let currentUser = null;
let selectedAvatarBase64 = "";

// Compress image to 256x256 JPEG so it saves cleanly in PostgreSQL
function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        // Center crop square
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

avatarInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  selectedAvatarBase64 = await compressImage(file);
  avatarPreview.src = selectedAvatarBase64;
  profileStatus.textContent = "Photo selected! Click 'Save Changes' to update.";
  profileStatus.className = "status-msg success";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  currentUser = user;
  emailReadonly.value = user.email;
  profileEmailSub.textContent = user.email;

  // Fetch latest saved profile from PostgreSQL
  try {
    const res = await fetch(`${API_BASE_URL}/users/${user.uid}`);
    if (res.ok) {
      const dbUser = await res.json();
      const name = dbUser.name || user.displayName || "User";
      displayNameInput.value = name;
      profileHeading.textContent = name;
      if (dbUser.avatar_url) {
        avatarPreview.src = dbUser.avatar_url;
        selectedAvatarBase64 = dbUser.avatar_url;
      } else if (user.photoURL) {
        avatarPreview.src = user.photoURL;
      }
    }
  } catch (err) {
    displayNameInput.value = user.displayName || "User";
    profileHeading.textContent = user.displayName || "User";
  }
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const newName = displayNameInput.value.trim();
  profileStatus.textContent = "Saving profile...";
  profileStatus.className = "status-msg success";

  try {
    await updateProfile(currentUser, { displayName: newName });

    const res = await fetch(`${API_BASE_URL}/users/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firebase_uid: currentUser.uid,
        name: newName,
        email: currentUser.email,
        avatar_url: selectedAvatarBase64 || currentUser.photoURL || ""
      })
    });

    if (!res.ok) throw new Error("Failed to save profile");

    profileHeading.textContent = newName;
    profileStatus.textContent = "Profile updated successfully!";
    profileStatus.className = "status-msg success";
  } catch (err) {
    profileStatus.textContent = err.message;
    profileStatus.className = "status-msg error";
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "login.html";
});