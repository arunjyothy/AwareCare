import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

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

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const saveBtn = document.getElementById("saveBtn");
const daysWrapper = document.getElementById("daysWrapper");
const slotsWrapper = document.getElementById("slotsWrapper");

let currentDoctorId = null;

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// --- 1. GENERATE 10-MINUTE SLOTS MATH (UPDATED TO 12:00 AM) ---
function generate10MinSlots() {
    const slots = [];
    let currentH = 9; // Starts at 9:00 AM
    let currentMin = 0;
    let endHour = 24; // Ends at 24:00 (12:00 AM Midnight)

    while (currentH < endHour) {
        let nextMin = currentMin + 10;
        let nextH = currentH;
        if (nextMin >= 60) {
            nextMin = 0;
            nextH++;
        }
        
        // Format to standard 12-hour AM/PM time, correctly handling 24:00 as 12:00 AM
        const formatTime = (h, m) => {
            let ampm = (h >= 12 && h < 24) ? 'PM' : 'AM';
            let hh = h % 12 || 12; 
            let mm = m < 10 ? '0' + m : m;
            return `${hh < 10 ? '0' + hh : hh}:${mm} ${ampm}`;
        };

        slots.push(`${formatTime(currentH, currentMin)} - ${formatTime(nextH, nextMin)}`);
        
        currentMin = nextMin;
        currentH = nextH;
    }
    return slots;
}

// Store the generated slots
const timeSlots = generate10MinSlots();

// --- 2. BUILD THE UI CHECKBOXES ---
function buildUI() {
    // Render Days
    daysOfWeek.forEach(day => {
        daysWrapper.innerHTML += `
            <label class="checkbox-label">
                <input type="checkbox" id="chk-day-${day}" value="${day}" class="day-cb">
                <span>${day}</span>
            </label>
        `;
    });

    // Render 10-Minute Slots
    timeSlots.forEach((slot, index) => {
        slotsWrapper.innerHTML += `
            <label class="checkbox-label">
                <input type="checkbox" id="chk-slot-${index}" value="${slot}" class="slot-cb">
                <span style="font-size: 12px;">${slot}</span>
            </label>
        `;
    });
}
buildUI();

// --- 3. LOAD DATA & TICK SAVED BOXES ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentDoctorId = user.uid;
        const docRef = doc(db, "Doctors", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            
            if (data.place) document.getElementById("docLocation").value = data.place;
            if (data.language) document.getElementById("docLanguage").value = data.language;
            if (data.fee !== undefined) document.getElementById("docFee").value = data.fee;

            if (data.Timings) {
                const savedDays = Object.keys(data.Timings);
                const savedSlots = new Set(); 

                savedDays.forEach(day => {
                    const chkDay = document.getElementById(`chk-day-${day}`);
                    if (chkDay) chkDay.checked = true;

                    if (data.Timings[day]) {
                        Object.keys(data.Timings[day]).forEach(slot => savedSlots.add(slot));
                    }
                });

                savedSlots.forEach(slot => {
                    const index = timeSlots.indexOf(slot);
                    if (index !== -1) {
                        const chkSlot = document.getElementById(`chk-slot-${index}`);
                        if (chkSlot) chkSlot.checked = true;
                    }
                });
            }
        }
    } else {
        window.location.href = "doctorlogin.html";
    }
});

// --- 4. SAVE TO FIRESTORE ---
saveBtn.onclick = async () => {
    if (!currentDoctorId) return;
    saveBtn.innerText = "Saving Parameters...";
    
    const newPlace = document.getElementById("docLocation").value;
    const newLang = document.getElementById("docLanguage").value;
    const newFee = document.getElementById("docFee").value;

    const orderedSelectedDays = daysOfWeek.filter(day => {
        const checkbox = document.getElementById(`chk-day-${day}`);
        return checkbox && checkbox.checked;
    });

    const orderedSelectedSlots = timeSlots.filter((slot, index) => {
        const checkbox = document.getElementById(`chk-slot-${index}`);
        return checkbox && checkbox.checked;
    });
    
    const structuredTimings = {};
    
    orderedSelectedDays.forEach(day => {
        structuredTimings[day] = {}; 
        orderedSelectedSlots.forEach(slot => {
            structuredTimings[day][slot] = { seat: 1 };
        });
    });
    
    try {
        const docRef = doc(db, "Doctors", currentDoctorId);
        
        await updateDoc(docRef, {
            place: newPlace,
            language: newLang,
            fee: newFee ? Number(newFee) : 0,
            Timings: structuredTimings 
        });
        
        saveBtn.innerText = "✓ Settings Updated Successfully";
        saveBtn.style.background = "#1a3a3a";
        
        setTimeout(() => {
            saveBtn.innerText = "Update Settings";
            saveBtn.style.background = "#2c5e5e";
        }, 2500);
        
    } catch (error) {
        console.error("Error updating settings:", error);
        alert("Failed to update settings. Check console.");
        saveBtn.innerText = "Update Settings";
    }
};

// --- 5. SIDEBAR UI LOGIC ---
document.getElementById("menuBtn").onclick = () => { sidebar.style.left = "0px"; overlay.style.display = "block"; };
const closeMenu = () => { sidebar.style.left = "-280px"; overlay.style.display = "none"; };
overlay.onclick = closeMenu;
window.closeMenu = closeMenu;

document.getElementById("navDashboard").onclick = () => window.location.href = "doctordashboard.html";
document.getElementById("logoutBtn").onclick = () => signOut(auth).then(() => window.location.href = "doctorlogin.html");