import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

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

const registerBtn = document.getElementById("registerBtn");
const statusMsg = document.getElementById("statusMsg");

// --- HELPER: AUTO-GENERATE 9AM to 5PM SCHEDULE ---
function generateDefaultTimings() {
    const slots = {};
    const defaultDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    
    // Create the 10-minute slots from 9:00 AM to 5:00 PM
    const dailySlots = {};
    let currentH = 9; 
    let currentMin = 0;
    let endHour = 17; // 5:00 PM

    const formatTime = (h, m) => {
        let ampm = h >= 12 ? 'PM' : 'AM';
        let hh = h % 12 || 12; 
        let mm = m < 10 ? '0' + m : m;
        return `${hh < 10 ? '0' + hh : hh}:${mm} ${ampm}`;
    };

    while (currentH < endHour) {
        let nextMin = currentMin + 10;
        let nextH = currentH;
        if (nextMin >= 60) { nextMin = 0; nextH++; }
        
        const slotString = `${formatTime(currentH, currentMin)} - ${formatTime(nextH, nextMin)}`;
        dailySlots[slotString] = { seat: 1 };
        
        currentMin = nextMin;
        currentH = nextH;
    }

    // Apply these slots to Monday-Saturday
    defaultDays.forEach(day => {
        slots[day] = { ...dailySlots };
    });

    return slots;
}


// --- CORE REGISTRATION LOGIC ---
registerBtn.onclick = async () => {
    const name = document.getElementById("docName").value.trim();
    const email = document.getElementById("docEmail").value.trim();
    const password = document.getElementById("docPassword").value.trim();
    const speci = document.getElementById("docSpeci").value.trim();
    const location = document.getElementById("docLocation").value;
    const language = document.getElementById("docLanguage").value;
    const fee = document.getElementById("docFee").value;

    if (!name || !email || !password || !speci) {
        statusMsg.style.color = "#ff4757";
        statusMsg.innerText = "Please fill in all required fields.";
        return;
    }

    if (password.length < 6) {
        statusMsg.style.color = "#ff4757";
        statusMsg.innerText = "Password must be at least 6 characters.";
        return;
    }

    registerBtn.disabled = true;
    registerBtn.innerText = "Creating Account & Schedule...";
    statusMsg.innerText = "";

    try {
        // 1. Create the Auth Account
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const newDoctorUid = userCredential.user.uid;

        // 2. Generate the default 9-5 schedule
        const defaultSchedule = generateDefaultTimings();

        // 3. Create the Firestore Document with the MATCHING UID
        await setDoc(doc(db, "Doctors", newDoctorUid), {
            Name: name,
            email: email,
            Speci: speci,
            place: location,
            language: language,
            fee: Number(fee),
            type: "Doctor",
            Rating: "5.0", 
            Timings: defaultSchedule // Instantly applies the 9-5 schedule
        });

        // 4. Log out immediately so the admin stays secure
        await signOut(auth);

        // Success Reset
        statusMsg.style.color = "#00b894";
        statusMsg.innerText = `Success! Dr. ${name} created with default 9-5 schedule.`;
        
        // Clear the form for the next one
        document.getElementById("docName").value = "";
        document.getElementById("docEmail").value = "";
        document.getElementById("docPassword").value = "";
        document.getElementById("docSpeci").value = "";
        
        registerBtn.disabled = false;
        registerBtn.innerText = "Create Doctor Profile";

    } catch (error) {
        console.error("Error creating doctor:", error);
        statusMsg.style.color = "#ff4757";
        statusMsg.innerText = error.message;
        
        registerBtn.disabled = false;
        registerBtn.innerText = "Create Doctor Profile";
    }
};