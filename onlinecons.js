import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc, addDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

// ---------------- FIREBASE ----------------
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

// ---------------- UI ----------------
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");

document.getElementById("menuBtn").onclick = () => {
    sidebar.style.left = "0px";
    overlay.style.display = "block";
};

overlay.onclick = () => {
    sidebar.style.left = "-300px";
    overlay.style.display = "none";
};

document.getElementById("navChat").onclick = () => location.href = "dashboard.html";
document.getElementById("navHospital").onclick = () => location.href = "FindHosp.html";
document.getElementById("logoutBtn").onclick = async () => {
    await signOut(auth);
    location.href = "login.html";
};

// ---------------- STATE ----------------
const doctorList = document.getElementById("doctorList");

let availableDoctors = {};
let selectedDoctorId = null;

let currentPatientId = null;
let currentPatientName = "Patient";

// ---------------- AUTH ----------------
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        location.href = "login.html";
        return;
    }

    currentPatientId = user.uid;

    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
        currentPatientName = userDoc.data().fullName || "Patient";
    }

    fetchFilteredDoctors("Kochi", "Malayalam");
});

// ---------------- FILTER BUTTON ----------------
document.getElementById("applyFiltersBtn").onclick = () => {
    const place = document.getElementById("selectState").value;
    const lang = document.getElementById("selectLanguage").value;

    fetchFilteredDoctors(place, lang);
};

// ---------------- FETCH DOCTORS ----------------
async function fetchFilteredDoctors(place, lang) {
    doctorList.innerHTML = "<p style='color:white'>Loading...</p>";
    availableDoctors = {};

    try {
        const q = query(
            collection(db, "Doctors"),
            where("place", "==", place),
            where("language", "==", lang),
            where("type", "==", "Doctor")
        );

        const snap = await getDocs(q);

        if (snap.empty) {
            doctorList.innerHTML = "<h3 style='color:white'>No doctors found</h3>";
            return;
        }

        doctorList.innerHTML = "";

        snap.forEach((docSnap) => {
            const dr = docSnap.data();
            availableDoctors[docSnap.id] = dr;

            doctorList.innerHTML += `
            <div class="dr-list-card">
                <div class="dr-info-wrapper">
                    <div class="dr-avatar">👨‍⚕️</div>
                    <div class="dr-details">
                        <h3>Dr. ${dr.Name}</h3>
                        <div class="dr-speci">${dr.Speci || "General Physician"}</div>
                        <div class="dr-meta">📍 ${dr.place} | 🗣️ ${dr.language}</div>
                    </div>
                </div>

                <div>
                    <div class="dr-fee">₹${dr.fee || 0}</div>
                    <button class="book-btn" data-id="${docSnap.id}">
                        Book Appointment
                    </button>
                </div>
            </div>`;
        });

    } catch (e) {
        console.error("Doctor fetch error:", e);
    }
}

// ---------------- BOOK BUTTON FIX ----------------
document.addEventListener("click", (e) => {
    if (e.target.classList.contains("book-btn")) {
        const id = e.target.getAttribute("data-id");
        openBookingModal(id);
    }
});

// ---------------- OPEN MODAL ----------------
function openBookingModal(drId) {
    selectedDoctorId = drId;

    const dr = availableDoctors[drId];

    alert(`Booking started for Dr. ${dr.Name}`);

    // 👉 Replace this later with your modal open
}

// ---------------- BOOKING (SIMPLE VERSION) ----------------
async function bookAppointment() {
    if (!selectedDoctorId) return;

    const dr = availableDoctors[selectedDoctorId];

    try {
        await addDoc(collection(db, "Appointments"), {
            patientId: currentPatientId,
            patientName: currentPatientName,
            doctorId: selectedDoctorId,
            doctorName: dr.Name,
            createdAt: new Date()
        });

        alert("Appointment booked successfully");

    } catch (e) {
        console.error("Booking error:", e);
        alert("Booking failed");
    }
}