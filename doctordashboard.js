import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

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
const patientList = document.getElementById("patientList");

let currentDoctorId = null;
let scheduledAppointments = [];

// --- SAFARI-FRIENDLY DATE PARSER ---
function parseAppointmentDate(dateStr, timeStr) {
    if (!dateStr || !timeStr) return new Date();
    const [year, month, day] = dateStr.split('-');
    const [time, ampm] = timeStr.split(' ');
    let [hours, minutes] = time.split(':');
    
    hours = parseInt(hours, 10);
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    
    return new Date(year, parseInt(month) - 1, day, hours, parseInt(minutes));
}

// --- LOAD DOCTOR PROFILE & APPOINTMENTS ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentDoctorId = user.uid;

        const docRef = doc(db, "Doctors", currentDoctorId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            document.getElementById("drGreeting").innerText = `Welcome, Dr. ${docSnap.data().Name}`;
        }

        fetchAppointments();
        setInterval(renderAppointments, 30000); // Check time every 30 seconds

    } else {
        window.location.href = "doctorlogin.html";
    }
});

// --- FETCH FROM FIRESTORE ---
async function fetchAppointments() {
    patientList.innerHTML = `<p style="color:#3d5a5a; text-align:center;">Loading upcoming consultations...</p>`;

    try {
        const q = query(collection(db, "Appointments"), where("doctorId", "==", currentDoctorId));
        const snap = await getDocs(q);

        scheduledAppointments = [];
        snap.forEach(docSnap => {
            const data = docSnap.data();
            if (data.status === "Scheduled") {
                scheduledAppointments.push({ id: docSnap.id, ...data });
            }
        });

        renderAppointments();

    } catch (error) {
        console.error("Error fetching appointments:", error);
        patientList.innerHTML = `<p style="color:#b03a2e;">Failed to load appointments.</p>`;
    }
}

// --- RENDER & CHECK TIME ---
function renderAppointments() {
    if (scheduledAppointments.length === 0) {
        patientList.innerHTML = `<div style="text-align:center; padding: 20px; color:#3d5a5a;">No upcoming appointments scheduled.</div>`;
        return;
    }

    // Sort using Safari-safe parser
    scheduledAppointments.sort((a, b) => {
        const timeA = a.timeSlot ? a.timeSlot.split('-')[0].trim() : "12:00 AM";
        const timeB = b.timeSlot ? b.timeSlot.split('-')[0].trim() : "12:00 AM";
        return parseAppointmentDate(a.date, timeA) - parseAppointmentDate(b.date, timeB);
    });

    patientList.innerHTML = "";
    const now = new Date();

    scheduledAppointments.forEach(appt => {
        const apptStartTimeStr = appt.timeSlot.split('-')[0].trim();
        
        // Use Safari-safe parser
        const apptDateObj = parseAppointmentDate(appt.date, apptStartTimeStr);
        const diffMins = Math.floor((apptDateObj - now) / 60000);

        const isTimeForSession = (diffMins <= 2 && diffMins >= -30);

        const typeIcon = appt.consultType === "Text Chat" ? "💬" : "📹";
        const btnClass = isTimeForSession ? "video-btn active" : "video-btn disabled";
        const btnText = isTimeForSession ? `${typeIcon} Start` : "Waiting...";
        
        const btnAction = isTimeForSession ? `onclick="window.location.href='consultationroom.html?sessionId=${appt.sessionId}'"` : "disabled";

        patientList.innerHTML += `
            <div class="patient-card">
                <div>
                    <div class="patient-name">👤 ${appt.patientName}</div>
                    <div style="font-size: 14px; color: #2c5e5e; font-weight: 600; margin-top: 6px;">
                        📅 ${appt.date} | ⏰ ${appt.timeSlot}
                    </div>
                    <div style="font-size: 12px; color: #7a94a8; margin-top: 4px; font-weight: 500;">
                        Type: ${appt.consultType || "Video Call"}
                    </div>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; gap: 10px; align-items: flex-end;">
                    <span style="font-size: 11px; font-weight: 700; color: #2c5e5e; background: rgba(44,94,94,0.1); padding: 4px 8px; border-radius: 6px;">
                        Fee: ₹${appt.fee}
                    </span>
                    <button class="${btnClass}" ${btnAction}>${btnText}</button>
                </div>
            </div>
        `;
    });
}

// --- MENU CONTROLS ---
document.getElementById("menuBtn").onclick = () => {
    sidebar.style.left = "0px";
    overlay.style.display = "block";
};

window.closeMenu = () => {
    sidebar.style.left = "-280px";
    overlay.style.display = "none";
};
overlay.onclick = window.closeMenu;

document.getElementById("logoutBtn").onclick = () => {
    signOut(auth).then(() => window.location.href = "doctorlogin.html");
};