import { auth, db } from "./firebase-config.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const loginForm = document.getElementById("loginForm");
const loginCard = document.getElementById("loginCard");
const verifyCard = document.getElementById("verifyCard");
const successCard = document.getElementById("successCard");

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("userInput").value.trim();
    const pass = document.getElementById("passInput").value.trim();

    try {
        // 1. REAL AUTH CHECK
        const userCredential = await signInWithEmailAndPassword(auth, email, pass);
        const user = userCredential.user;

        // 2. FETCH DATA FROM DATABASE
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            const userData = userDoc.data();

            // Only using phone (no disability anymore)
            const phone = userData.phoneNumber || "**********";
            const maskedPhone = phone.replace(/.(?=.{4})/g, "*");
            
            // 3. SHOW VERIFICATION OVERLAY
            loginCard.classList.add("hidden");
            verifyCard.classList.remove("hidden");
            document.getElementById("verifyMsg").innerText = `Step 2: Code sent to ${maskedPhone}`;
        }

    } catch (error) {
        console.error(error.code);
        alert("Invalid Email or Password. Please try again.");
    }
});

// Final Step: Verify OTP button logic
document.getElementById("verifyBtn").addEventListener("click", () => {
    const otp = document.getElementById("otpCode").value;

    if (otp === "123456") { // Simulated verification
        verifyCard.classList.add("hidden");
        successCard.classList.remove("hidden");

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 2000);
    } else {
        alert("Incorrect code. Use 123456.");
    }
});