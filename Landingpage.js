import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyC3TDkzwIPVeBaIs7QQ6x2K2bkcpXB8nXE",
    authDomain: "awarecare-47aee.firebaseapp.com",
    projectId: "awarecare-47aee",
    storageBucket: "awarecare-47aee.firebasestorage.app",
    messagingSenderId: "836211389935",
    appId: "1:836211389935:web:5150a3088b06d8bff2f21a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Select Elements
const navGetStarted = document.getElementById('navGetStarted');
const mainGetStarted = document.getElementById('mainGetStarted');
const navLogin = document.getElementById('navLogin');
const doctorLogin = document.getElementById('doctorLogin');

// --- Enhanced Smooth Redirection ---
const redirect = (target) => {
    // Fade out effect
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
    
    setTimeout(() => {
        window.location.href = target;
    }, 600);
};

// Unified Event Listeners
navGetStarted.addEventListener('click', () => redirect('signup.html'));
mainGetStarted.addEventListener('click', () => redirect('signup.html'));
navLogin.addEventListener('click', () => redirect('login.html'));
doctorLogin.addEventListener('click', () => redirect('doctorlogin.html'));

// Auth Observer - Auto-routing for logged-in users
const AUTO_REDIRECT = false;

onAuthStateChanged(auth, (user) => {
    if (AUTO_REDIRECT && user && user.emailVerified) {
        if (document.body.style.opacity !== '0') {
            redirect('dashboard.html');
        }
    }
});