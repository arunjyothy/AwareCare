import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyC3TDkzwIPVeBaIs7QQ6x2K2bkcpXB8nXE",
    authDomain: "awarecare-47aee.firebaseapp.com",
    projectId: "awarecare-47aee",
    storageBucket: "awarecare-47aee.firebasestorage.app",
    messagingSenderId: "836211389935",
    appId: "1:836211389935:web:5150a3088b06d8bff2f21a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const loginForm = document.getElementById('doctorLoginForm');
const loginBtn = document.getElementById('drLoginBtn');

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const emailValue = document.getElementById('drEmail').value.trim();
    const passwordValue = document.getElementById('drPassword').value;

    // 1. Domain Check: Only @awarecare emails allowed
    if (!emailValue.endsWith("@awarecare.com")) {
        alert("Access Denied: Use your official @awarecare.com practitioner email.");
        return;
    }

    loginBtn.innerText = "Verifying Practitioner...";
    loginBtn.disabled = true;

    try {
        // 2. Auth Check: Verify email/password against Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, emailValue, passwordValue);
        const user = userCredential.user;

        // 3. Role Check: Look inside the 'Doctors' collection for this UID
        const docRef = doc(db, "Doctors", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().type === "Doctor") {
            // Success! 
            alert("Practitioner Verified. Welcome, " + (docSnap.data().name || "Doctor"));
            window.location.href = 'doctordashboard.html';
        } else {
            // Not a doctor! Force sign-out so they aren't "logged in" as a patient
            await signOut(auth);
            throw new Error("Unauthorized: This account is not registered in the Practitioner Registry.");
        }
        
    } catch (error) {
        alert(error.message);
        loginBtn.innerText = "Verify Practitioner";
        loginBtn.disabled = false;
    }
});