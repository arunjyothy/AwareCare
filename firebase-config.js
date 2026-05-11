// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC3TDkzwIPVeBaIs7QQ6x2K2bkcpXB8nXE",
  authDomain: "awarecare-47aee.firebaseapp.com",
  projectId: "awarecare-47aee",
  storageBucket: "awarecare-47aee.firebasestorage.app",
  messagingSenderId: "836211389935",
  appId: "1:836211389935:web:5150a3088b06d8bff2f21a",
  measurementId: "G-JJMF74PEZ6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services so signup.js or login.js can use them
export const auth = getAuth(app);
export const db = getFirestore(app);