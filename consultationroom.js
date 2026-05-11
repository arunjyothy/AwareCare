import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, updateDoc, addDoc, onSnapshot, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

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

// Grab Session ID from URL
const urlParams = new URLSearchParams(window.location.search);
const sessionId = urlParams.get('sessionId');

if (!sessionId) {
    alert("Invalid Room. Redirecting back.");
    window.location.href = "login.html";
}

let currentUserUid = null;
let currentUserName = "Guest";
let isDoctor = false;
let apptDocId = null;
let apptData = null;
let roomInitialized = false;

// UI Elements
const waitingScreen = document.getElementById("waitingScreen");
const waitingText = document.getElementById("waitingText");
const roomContainer = document.getElementById("roomContainer");
const roomTitle = document.getElementById("roomTitle");
const videoSection = document.getElementById("videoSection");
const chatSection = document.getElementById("chatSection");
const chatMessages = document.getElementById("chatMessages");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

// --- 1. AUTHENTICATE & FIND APPOINTMENT ---
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserUid = user.uid;

        // Query database to find the appointment matching this sessionId
        const q = query(collection(db, "Appointments"), where("sessionId", "==", sessionId));
        const snap = await getDocs(q);

        if (snap.empty) {
            alert("Secure Session not found.");
            return window.location.href = "login.html";
        }

        const apptDoc = snap.docs[0];
        apptDocId = apptDoc.id;
        apptData = apptDoc.data();

        // Security Check: Ensure user is either the mapped Doctor or Patient
        if (currentUserUid === apptData.doctorId) {
            isDoctor = true;
            currentUserName = "Dr. " + apptData.doctorName;
            roomTitle.innerText = `Consultation with ${apptData.patientName}`;
            
            // DOCTOR: Mark presence as true immediately
            await updateDoc(doc(db, "Appointments", apptDocId), { doctorPresent: true });
            unlockRoom();

        } else if (currentUserUid === apptData.patientId) {
            isDoctor = false;
            currentUserName = apptData.patientName;
            roomTitle.innerText = `Consultation with Dr. ${apptData.doctorName}`;
            
            // PATIENT: Listen live to see when Doctor arrives
            listenForDoctorArrival();

        } else {
            alert("Unauthorized access.");
            return window.location.href = "login.html";
        }

    } else {
        window.location.href = "login.html";
    }
});

// --- 2. WAITING ROOM LOGIC ---
function listenForDoctorArrival() {
    waitingText.innerText = `Waiting for Dr. ${apptData.doctorName} to join...`;
    
    // Live snapshot listener on this specific document
    onSnapshot(doc(db, "Appointments", apptDocId), (docSnap) => {
        const liveData = docSnap.data();
        if (liveData && liveData.doctorPresent === true && !roomInitialized) {
            unlockRoom();
        } else if (liveData && liveData.status === "Completed") {
            alert("This consultation has been ended by the doctor.");
            window.location.href = "dashboard.html";
        }
    });
}

// --- 3. UNLOCK ROOM & HANDLE CONSULT TYPE ---
function unlockRoom() {
    roomInitialized = true;
    waitingScreen.style.display = "none";
    roomContainer.style.opacity = "1";

    // Handle the Patient's Choice (Video Call vs Text Chat)
    if (apptData.consultType === "Text Chat") {
        videoSection.style.display = "none"; // Hide Video
        chatSection.style.flex = "1"; // Make Chat full screen
    } else {
        // Only load Jitsi if it's a Video Call
        startVideoCall();
    }

    // Always load the chat
    loadChat();
}

// --- 4. START SECURE VIDEO ---
function startVideoCall() {
    const domain = 'meet.jit.si';
    const options = {
        roomName: 'AwareCare_Consult_' + sessionId,
        width: '100%', height: '100%',
        parentNode: document.querySelector('#jitsi-container'),
        userInfo: { displayName: currentUserName },
        configOverwrite: { startWithAudioMuted: false, startWithVideoMuted: false, prejoinPageEnabled: false },
        interfaceConfigOverwrite: { SHOW_JITSI_WATERMARK: false }
    };
    new JitsiMeetExternalAPI(domain, options);
}

// --- 5. FIRESTORE REAL-TIME CHAT ---
function loadChat() {
    const messagesRef = collection(db, `Appointments/${apptDocId}/messages`);
    const q = query(messagesRef, orderBy("timestamp", "asc"));

    onSnapshot(q, (snapshot) => {
        chatMessages.innerHTML = ""; 
        snapshot.forEach((docSnap) => {
            const msg = docSnap.data();
            const isMe = msg.senderId === currentUserUid;
            
            chatMessages.innerHTML += `
                <div class="msg-bubble ${isMe ? 'me' : 'them'}">
                    <div class="msg-sender">${isMe ? 'You' : msg.senderName}</div>
                    <div>${msg.text}</div>
                </div>
            `;
        });
        chatMessages.scrollTop = chatMessages.scrollHeight;
    });
}

// --- SEND MESSAGE ---
async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = ""; 
    
    try {
        await addDoc(collection(db, `Appointments/${apptDocId}/messages`), {
            text: text, senderId: currentUserUid, senderName: currentUserName, timestamp: serverTimestamp()
        });
    } catch (e) { console.error("Error sending message:", e); }
}

document.getElementById("sendBtn").onclick = sendMessage;
chatInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });

// --- END CONSULTATION ---
document.getElementById("leaveRoomBtn").onclick = async () => {
    const confirmLeave = confirm("Are you sure you want to end this consultation?");
    if (confirmLeave) {
        if (isDoctor) {
            // Mark as completed so patient is gracefully removed
            await updateDoc(doc(db, "Appointments", apptDocId), { 
                doctorPresent: false, 
                status: "Completed" 
            });
            window.location.href = "doctordashboard.html";
        } else {
            window.location.href = "dashboard.html";
        }
    }
};