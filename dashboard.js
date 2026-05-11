import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const API_BASE = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
  ? "http://localhost:3000"
  : "https://YOUR-NODE-SERVER-URL.com";
const DEMO_MODE = true;

window.addEventListener("DOMContentLoaded", () => {

    /* ──────────────────────── FIREBASE ──────────────────────── */
    const firebaseConfig = {
        apiKey: "AIzaSyC3TDkzwIPVeBaIs7QQ6x2K2bkcpXB8nXE",
        authDomain: "awarecare-47aee.firebaseapp.com",
        projectId: "awarecare-47aee",
        storageBucket: "awarecare-47aee.appspot.com",
        messagingSenderId: "836211389935",
        appId: "1:836211389935:web:5150a3088b06d8bff2f21a"
    };
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db   = getFirestore(app);

    /* ──────────────────────── STATE ────────────────────────── */
    const chatArea  = document.getElementById("chatArea");
    const chatInput = document.getElementById("chatInput");
    const sendBtn   = document.getElementById("sendBtn");
    const sidebar   = document.getElementById("sidebar");

    let currentSessionId = newSessionId();
    let awaitingYesNo    = false;
    let isBotThinking    = false;
    let userInitials     = "P";

    function newSessionId() { return "session_" + Date.now(); }
    function getTime() {
        return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    /* ──────────────────────── AUTH ─────────────────────────── */
    onAuthStateChanged(auth, async (user) => {
        if (!user) { window.location.href = "login.html"; return; }

        let displayName = user.displayName || "there";
        try {
            const snap = await getDoc(doc(db, "users", user.uid));
            if (snap.exists()) {
                const d = snap.data();
                displayName = d.fullName || displayName;
                document.getElementById("p-name").innerText  = d.fullName    || "—";
                document.getElementById("p-email").innerText = d.email       || user.email || "—";
                document.getElementById("p-phone").innerText = d.phoneNumber || "Not provided";
                document.getElementById("p-sex").innerText   = d.sex || d.gender || "Not specified";
                document.getElementById("pmName").innerText  = d.fullName    || "Patient";
                document.getElementById("pmAvatar").innerText = (d.fullName || "P")[0].toUpperCase();
            }
        } catch (e) { console.warn("Firestore error:", e); }

        userInitials = displayName[0].toUpperCase();
        document.getElementById("userInitial").innerText     = userInitials;
        document.getElementById("userNameDisplay").innerText = displayName;

        showWelcome(displayName);
    });

    /* ──────────────────── WELCOME CARD ─────────────────────── */
    function showWelcome(name) {
        const card = document.createElement("div");
        card.className = "welcome-card";
        card.innerHTML = `
            <div class="wc-icon">🩺</div>
            <h3>Hello, ${escHtml(name)}!</h3>
            <p>I'm your AI health assistant. Tell me how you're feeling and I'll ask you a few focused follow-up questions to help assess your symptoms accurately.<br><br>
            <strong style="color:#f8f0f3;">Everything you share is private and secure.</strong></p>
            <button class="welcome-start-btn" id="startBtn">Start Symptom Check &rarr;</button>`;
        chatArea.appendChild(card);
        scrollBottom();

        document.getElementById("startBtn").onclick = () => {
            card.remove();
            addBotMsg("Please describe your main symptom or how you're feeling. For example: \"I have a fever and body ache.\"");
        };
    }

    /* ──────────────────────── SIDEBAR ──────────────────────── */
    document.getElementById("menuBtn").onclick = () => {
        const isOpen = sidebar.style.left === "0px";
        sidebar.style.left = isOpen ? "-290px" : "0px";
        document.getElementById("sidebarOverlay").style.display = isOpen ? "none" : "block";
    };
    document.getElementById("sidebarOverlay").onclick = closeSidebar;

    function closeSidebar() {
        sidebar.style.left = "-290px";
        document.getElementById("sidebarOverlay").style.display = "none";
    }
// ================= DASHBOARD NAVIGATION =================

// Home / Logo Logic
document.getElementById("logoHome").onclick = () => { 
    closeSidebar(); 
    resetSession(); 
};

// Session Management
document.getElementById("newSessionBtn").onclick = resetSession;

// Logout Logic
document.getElementById("logoutBtn").onclick = () => {
    signOut(auth).then(() => {
        window.location.href = "login.html";
    });
};

// --- ROUTING PANEL ---

// 1. Online Consultation
document.getElementById("navConsult").onclick = () => {
    window.location.href = "onlinecons.html";
};

// 2. Smart Hospital Finder (FindHosp.html)
document.getElementById("navHospital").onclick = () => {
    window.location.href = "FindHosp.html";
};

// 3. Medical History (medical_dashboard.html)
document.getElementById("navHistory").onclick = () => {
    window.location.href = "medical_dashboard.html";
};

// 4. About AwareCare
document.getElementById("navAbout").onclick = () => {
    window.location.href = "about.html";
};

    /* Profile modal */
    document.getElementById("profileBox").onclick = () => {
        closeSidebar();
        document.getElementById("profileOverlay").style.display = "flex";
    };
    document.getElementById("closeProfileBtn").onclick = () => {
        document.getElementById("profileOverlay").style.display = "none";
    };
    document.getElementById("profileOverlay").onclick = (e) => {
        if (e.target === document.getElementById("profileOverlay"))
            document.getElementById("profileOverlay").style.display = "none";
    };

    /* ──────────────────── RESET SESSION ────────────────────── */
    function resetSession() {
        chatArea.innerHTML = '<div class="date-sep">Today</div>';
        currentSessionId   = newSessionId();
        awaitingYesNo      = false;
        isBotThinking      = false;
        enableInput();
        document.getElementById("inputHint").innerHTML = "💡 Describe how you feel — the more detail, the better the analysis";
        showWelcome(document.getElementById("userNameDisplay").innerText);
    }

    /* ─────────────────── SEND MESSAGE ──────────────────────── */
    function sendMessage(text) {
        text = text.trim();
        if (!text || isBotThinking) return;
        chatInput.value = "";
        autoResize();
        addUserMsg(text);
        removeQuickReplies();
        awaitingYesNo = false;
        showTyping();
        disableInput();
        botReply(text);
    }

    sendBtn.onclick = () => sendMessage(chatInput.value);
    chatInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(chatInput.value); }
    });
    chatInput.addEventListener("input", autoResize);

    function autoResize() {
        chatInput.style.height = "22px";
        chatInput.style.height = Math.min(chatInput.scrollHeight, 110) + "px";
    }

    /* ──────────────────── ADD MESSAGES ─────────────────────── */
    function addUserMsg(text) {
        const row = document.createElement("div");
        row.className = "msg-row user-row";
        row.innerHTML = `
            <div>
                <div class="msg-bubble user-bubble">${escHtml(text)}</div>
                <div class="msg-meta"><span class="msg-time">${getTime()}</span></div>
            </div>
            <div class="msg-avatar user-avatar-chat">${userInitials}</div>`;
        chatArea.appendChild(row);
        scrollBottom();
    }

    function addBotMsg(text, isQuestion = false) {
        const row = document.createElement("div");
        row.className = "msg-row bot-row";
        row.innerHTML = `
            <div class="msg-avatar bot-avatar">🤖</div>
            <div>
                <div class="msg-bubble bot-bubble">${escHtml(text)}</div>
                <div class="msg-meta"><span class="msg-time">${getTime()}</span></div>
            </div>`;
        chatArea.appendChild(row);
        scrollBottom();

        if (isQuestion) {
            setTimeout(() => addQuickReplies(), 200);
        }
    }

    /* ──────────────────── QUICK REPLIES ────────────────────── */
    function addQuickReplies() {
        removeQuickReplies();
        awaitingYesNo = true;
        const qr = document.createElement("div");
        qr.className = "quick-replies";
        qr.id = "quickReplies";
        qr.innerHTML = `
            <button class="qr-btn yes"   id="qrYes">&#10003; Yes, I have this</button>
            <button class="qr-btn no"    id="qrNo">&#10007; No, I don't</button>
            <button class="qr-btn other" id="qrOther">&#9702; Unsure / type reply</button>`;
        chatArea.appendChild(qr);
        scrollBottom();
        document.getElementById("inputHint").innerHTML = "💡 Use the quick reply buttons or type your answer below";

        document.getElementById("qrYes").onclick   = () => { disableQuickReplies(); sendMessage("yes"); };
        document.getElementById("qrNo").onclick    = () => { disableQuickReplies(); sendMessage("no");  };
        document.getElementById("qrOther").onclick = () => {
            removeQuickReplies();
            chatInput.focus();
            document.getElementById("inputHint").innerHTML = "💬 Type your response in detail";
        };
    }

    function removeQuickReplies() {
        const el = document.getElementById("quickReplies");
        if (el) el.remove();
        awaitingYesNo = false;
    }

    function disableQuickReplies() {
        ["qrYes", "qrNo", "qrOther"].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.disabled = true;
        });
    }

    /* ─────────────────── TYPING INDICATOR ──────────────────── */
    function showTyping() {
        const row = document.createElement("div");
        row.className = "typing-row";
        row.id = "typingRow";
        row.innerHTML = `
            <div class="msg-avatar bot-avatar">🤖</div>
            <div>
                <div class="typing-bubble">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
                <div class="typing-label">AI is thinking...</div>
            </div>`;
        chatArea.appendChild(row);
        scrollBottom();
        isBotThinking = true;
    }

    function hideTyping() {
        const el = document.getElementById("typingRow");
        if (el) el.remove();
        isBotThinking = false;
    }

    /* ────────────────────── BOT REPLY ──────────────────────── */
    async function botReply(msg) {
        if (DEMO_MODE) {
            // ===== TEMPORARY DEMO RESPONSE (1 second delay) =====
            setTimeout(() => {
                const text = msg.toLowerCase().replace(/[^\w\s]/g, "");
                const confidence = Math.floor(75 + Math.random() * 10);
                const prefixes = [
                    "Based on your symptoms:",
                    "From what you described:",
                    "Initial assessment:"
                ];
                const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
                let responseText = "";

                if (text.includes("chest pain")) {
                    responseText = "⚠️ Serious symptom detected\nAdvice: Seek immediate medical attention.";
                } else if (text.includes("fever") && text.includes("headache")) {
                    responseText = `${prefix}\nPossible condition: Viral Infection\nConfidence: ${confidence}%\nAdvice: Rest, hydrate, and monitor symptoms.`;
                } else if (text.includes("fever")) {
                    responseText = `${prefix}\nPossible condition: Viral Fever\nConfidence: ${confidence}%\nAdvice: Rest and drink fluids.`;
                } else if (text.includes("cold") || text.includes("cough")) {
                    responseText = `${prefix}\nPossible condition: Common Cold\nConfidence: ${confidence}%\nAdvice: Stay hydrated and rest.`;
                } else if (text.includes("headache")) {
                    responseText = `${prefix}\nPossible condition: Migraine\nConfidence: ${confidence}%\nAdvice: Avoid stress and take rest.`;
                } else {
                    responseText = `${prefix}\nCondition unclear\nConfidence: ${confidence}%\nAdvice: Consult a doctor if symptoms persist.`;
                }

                hideTyping();
                enableInput();
                addBotMsg(responseText);
            }, 1000);
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: msg, sessionId: currentSessionId })
            });
            if (!res.ok) throw new Error(`Server ${res.status}`);
            const data = await res.json();
            hideTyping();
            enableInput();

            if (data.isFinal) {
                showDiagnosisCard(data);
                currentSessionId = newSessionId();
            } else if (data.reply) {
                const isYN = isYesNoQuestion(data.reply);
                addBotMsg(data.reply, isYN);
                if (!isYN) {
                    document.getElementById("inputHint").innerHTML = "💡 Describe further or answer the question";
                }
            }
        } catch (err) {
            console.error("Fetch error:", err);
            hideTyping();
            enableInput();
            addBotMsg("I'm having trouble reaching the diagnostic engine right now. Please make sure the backend server is running and try again.");
        }
    }

    /* Detect yes/no symptom questions from the backend */
    function isYesNoQuestion(text) {
        const t = text.toLowerCase();
        return t.includes("do you have")         ||
               t.includes("are you experiencing") ||
               t.includes("have you had")         ||
               t.includes("is there")             ||
               t.includes("do you feel")          ||
               t.includes("did you notice")       ||
               t.includes("have you noticed")     ||
               (t.endsWith("?") && t.length < 200);
    }

    /* ───────────────── DIAGNOSIS CARD ──────────────────────── */
    function showDiagnosisCard(data) {
        addBotMsg("I've completed my analysis. Here is a summary of the most likely conditions based on your symptoms:");

        const card = document.createElement("div");
        card.className = "diagnosis-card";

        const preds = data.predictions || [];
        let rowsHTML = "";
        preds.slice(0, 5).forEach((p, i) => {
            const pct = parseFloat(p.confidence) || 0;
            rowsHTML += `
                <div class="diagnosis-row">
                    <div class="dr-rank">${i + 1}</div>
                    <div class="dr-name">${escHtml(p.disease)}</div>
                    <div class="dr-conf-bar-wrap">
                        <div class="dr-conf-bar">
                            <div class="dr-conf-fill" style="width:${pct}%"></div>
                        </div>
                        <div class="dr-conf-pct">${pct.toFixed(1)}%</div>
                    </div>
                </div>`;
        });

        if (!rowsHTML) {
            rowsHTML = `<div style="color:var(--text-muted);font-size:13px;padding:12px 0;">
                No specific predictions were returned. Please describe more symptoms.</div>`;
        }

        const topConf = parseFloat(preds[0]?.confidence ?? 0);
        const advice  = topConf > 90
            ? "High-confidence result. We strongly recommend consulting a specialist promptly."
            : "These are possible conditions. Please visit a general practitioner for a proper in-person examination.";

        card.innerHTML = `
            <div class="dc-header">
                <div class="dc-icon">🔬</div>
                <div>
                    <div class="dc-title">Symptom Analysis Report</div>
                    <div class="dc-subtitle">Based on your symptoms — not a substitute for medical diagnosis</div>
                </div>
            </div>
            ${rowsHTML}
            <div class="dc-advice">
                <div class="advice-icon">&#9888;&#65039;</div>
                <div>${escHtml(advice)}</div>
            </div>
            <div class="dc-actions">
                <button class="dc-btn primary" id="bookDrBtn">Book a Doctor</button>
                <button class="dc-btn ghost"   id="newCheckupBtn2">New Checkup</button>
            </div>`;

        chatArea.appendChild(card);
        scrollBottom();

        document.getElementById("bookDrBtn").onclick     = () => window.location.href = "onlinecons.html";
        document.getElementById("newCheckupBtn2").onclick = resetSession;
    }

    /* ─────────────────────── HELPERS ───────────────────────── */
    function scrollBottom() { chatArea.scrollTop = chatArea.scrollHeight; }
    function disableInput()  { sendBtn.disabled = true;  chatInput.disabled = true; }
    function enableInput()   { sendBtn.disabled = false; chatInput.disabled = false; chatInput.focus(); }
    function escHtml(str) {
        return String(str)
            .replace(/&/g,  "&amp;")
            .replace(/</g,  "&lt;")
            .replace(/>/g,  "&gt;")
            .replace(/"/g,  "&quot;");
    }

});
