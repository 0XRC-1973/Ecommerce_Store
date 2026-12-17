import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCLNzxxmzWu2KKSXpDlO3kMhMF3N_zxnBg",
  authDomain: "ecommercestore-b6582.firebaseapp.com",
  projectId: "ecommercestore-b6582",
  storageBucket: "ecommercestore-b6582.firebasestorage.app",
  messagingSenderId: "1089755822504",
  appId: "1:1089755822504:web:5e01df78e3c4d679dc059d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const API_BASE_URL = "http://localhost:5000/api";