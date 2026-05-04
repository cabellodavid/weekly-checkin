/* ============================================
   Firebase Configuration
   ============================================
   STEP 1: Go to https://console.firebase.google.com/
   STEP 2: Create a new project (anything you like, e.g. "weekly-checkin")
   STEP 3: Click the </> Web icon to register a web app — give it any nickname
   STEP 4: Copy the firebaseConfig values into the object below
   STEP 5: In Firebase console: Build → Firestore Database → Create database
           → Start in TEST MODE (allows reads/writes for 30 days; fine for class)
   STEP 6: Save this file and reload — you should see "Connected" in the header
   ============================================
   The app will run in LOCAL MODE (browser localStorage) if Firebase is not
   configured, so you can demo it immediately. For true multi-user persistence
   on GitHub Pages, fill in the values below.
   ============================================ */

const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Don't edit below this line
window.FIREBASE_CONFIG = firebaseConfig;
window.FIREBASE_ENABLED = !firebaseConfig.apiKey.startsWith("YOUR_");
