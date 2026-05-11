import { auth, db } from "./firebase-config.js";
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";

const signupForm = document.getElementById("signupForm");
const signupCard = document.getElementById("signupCard");
const successCard = document.getElementById("successCard");

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("userName").value.trim();
  const email = document.getElementById("userEmail").value.trim();
  const phone = document.getElementById("userPhone").value.trim();
  const dob = document.getElementById("userDOB").value;
  const sex = document.getElementById("userSex").value;
  const disability = document.getElementById("userDisability").value;
  const pass = document.getElementById("userPass").value;
  const confirmPass = document.getElementById("userConfirmPass").value;

  if (pass !== confirmPass) {
    alert("Passwords do not match!");
    return;
  }

  const submitBtn = document.getElementById("submitBtn");
  submitBtn.disabled = true;
  submitBtn.innerText = "Creating Profile...";

  try {
    // 1. Create Auth Account
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    const user = userCredential.user;

    // 2. Send the Verification Link (The template you saw in Console)
    await sendEmailVerification(user);

    // 3. Update Display Name
    await updateProfile(user, { displayName: name });

    // 4. Save to Firestore
    await setDoc(doc(db, "users", user.uid), {
      fullName: name,
      email: email,
      phoneNumber: phone,
      dateOfBirth: dob,
      gender: sex,
      disabilityStatus: disability,
      uid: user.uid,
      createdAt: new Date()
    });

    // 5. Show Success UI
    signupCard.classList.add("hidden");
    successCard.classList.remove("hidden");
    // The success card should tell the user to check their email!

  } catch (error) {
    console.error("Signup Error:", error.message);
    alert(error.message);
    submitBtn.disabled = false;
    submitBtn.innerText = "Register";
  }
});