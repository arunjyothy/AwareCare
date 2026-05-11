import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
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

const reportContainer = document.getElementById('reportContainer');
let currentUserName = "Valued Patient";

// ================= AUTH =================
onAuthStateChanged(auth, async (user) => {
    if (user) {
        try {
            // ✅ FETCH FROM users -> fullName (CORRECT FIELD)
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
                currentUserName = userDoc.data().fullName || "Valued Patient";
            }

            // Fetch medical data
            const medicalDoc = await getDoc(doc(db, "Medical_Dash", user.uid));

            if (medicalDoc.exists()) {
                renderEntry(medicalDoc.data(), user.uid);
            } else {
                reportContainer.innerHTML = `
                    <div style="text-align:center; padding:50px; color:#999;">
                        No clinical records found.
                    </div>`;
            }

        } catch (error) {
            console.error(error);
            reportContainer.innerHTML = `
                <div style="text-align:center; padding:50px; color:#ff4d6d;">
                    Access Error: Check permissions.
                </div>`;
        }
    } else {
        window.location.href = "login.html";
    }
});

// ================= UI CARD =================
function renderEntry(data, uid) {
    reportContainer.innerHTML = "";

    const card = document.createElement('div');
    card.className = 'report-card';

    card.innerHTML = `
        <div class="report-info">
            <h3 style="color:white;">${data.disease}</h3>

            <div style="margin-top:10px;">
                <span>📅 ${data.date}</span><br>
                <span>🕒 ${data.time}</span><br>
                <span>ID: <b>${uid.substring(0,8)}</b></span>
            </div>

            <div style="margin-top:10px; padding:5px 10px; background:#222; color:#fff; display:inline-block;">
                ${data.severity_level} (Score: ${data.severity_score})
            </div>
        </div>

        <button onclick="generateProfessionalPDF('${btoa(JSON.stringify(data))}', '${uid}')">
            Download Report
        </button>
    `;

    reportContainer.appendChild(card);
}

// ================= PDF =================
window.generateProfessionalPDF = (encodedData, uid) => {

    const data = JSON.parse(atob(encodedData));
    const printWindow = window.open('', '_blank');

    printWindow.document.write(`
    <html>
    <head>
        <title>Clinical_Report_${uid.substring(0,6)}</title>

        <style>
            @page { size: A4; margin: 20mm; }

            body {
                font-family: 'Times New Roman';
                color: #111;
            }

            .header {
                border-bottom: 2px solid #000;
                padding-bottom: 10px;
                margin-bottom: 25px;
                display:flex;
                justify-content:space-between;
            }

            .logo {
                font-size:26px;
                font-weight:700;
                letter-spacing:1px;
            }

            .title {
                text-align:center;
                font-weight:bold;
                margin:20px 0;
                text-decoration: underline;
            }

            .warning {
                text-align:center;
                color:#e60023;
                font-size:12px;
                margin-bottom:15px;
            }

            table {
                width:100%;
                border-collapse: collapse;
                margin-bottom:20px;
            }

            td {
                border:1px solid #ddd;
                padding:8px;
            }

            .label {
                background:#f5f5f5;
                font-weight:bold;
            }

            .section {
                margin-bottom:20px;
            }

            .box {
                border:1px dashed #000;
                padding:10px;
            }

            .footer {
                margin-top:50px;
                display:flex;
                justify-content:space-between;
            }

            .sign {
                border-top:1px solid #000;
                width:200px;
                text-align:center;
                font-size:12px;
                padding-top:5px;
            }

            .disclaimer {
                margin-top:40px;
                font-size:11px;
                color:#555;
                border-top:1px solid #ddd;
                padding-top:10px;
            }
        </style>
    </head>

    <body>

        <!-- HEADER -->
        <div class="header">
            <div class="logo">
                <span style="color:#000;">Aware</span><span style="color:#e60023;">Care</span>
            </div>

            <div style="font-size:12px;">
                Date: ${data.date}<br>
                Time: ${data.time}<br>
                Ref: AC-${uid.substring(0,8)}
            </div>
        </div>

        <!-- TITLE -->
        <div class="title">PRELIMINARY CLINICAL REPORT</div>

        <!-- WARNING -->
        <div class="warning">
            ⚠ This report is NOT 100% accurate. For informational purposes only.
        </div>

        <!-- PATIENT -->
        <table>
            <tr>
                <td class="label">Patient Name</td>
                <td>${currentUserName}</td>
                <td class="label">Patient UID</td>
                <td>${uid}</td>
            </tr>

            <tr>
                <td class="label">Type</td>
                <td>AI Screening</td>
                <td class="label">Status</td>
                <td>Completed</td>
            </tr>
        </table>

        <!-- RESULT -->
        <div class="section">
            <b>Diagnosis</b>
            <div class="box">
                Likely condition: <b>${data.disease}</b><br>
                Confidence: <b>${(data.confidence * 100).toFixed(2)}%</b>
            </div>
        </div>

        <!-- SEVERITY -->
        <div class="section">
            <b>Severity</b><br>
            Level: ${data.severity_level}<br>
            Score: ${data.severity_score}
        </div>

        <!-- RECOMMEND -->
        <div class="section">
            <b>Recommendation</b><br>
            ${data.recommendation.replace('_',' ').toUpperCase()}
        </div>

        <!-- SIGN -->
        <div class="footer">
            <div class="sign">Patient Signature</div>
            <div class="sign">AwareCare AI System</div>
        </div>

        <!-- DISCLAIMER -->
        <div class="disclaimer">
            This report is generated using AI-based analysis and is intended for informational purposes only. 
            It does not replace professional medical advice. Consult a qualified doctor.
        </div>

    </body>
    </html>
    `);

    printWindow.document.close();

    setTimeout(() => {
        printWindow.print();
    }, 500);
};

// ================= NAV =================
const navActions = {
    navChat: () => window.location.href = "dashboard.html",
    navConsult: () => window.location.href = "onlinecons.html",
    navHistory: () => window.location.href = "medical_dashboard.html",
    navHospital: () => window.location.href = "FindHosp.html",
    logoutBtn: () => signOut(auth).then(() => window.location.href = "login.html")
};

Object.keys(navActions).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onclick = navActions[id];
});