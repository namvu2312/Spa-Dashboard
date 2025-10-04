
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// IMPORTANT: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyAHOy4E7cCzB_cvSDf3hry6Q2PTFK4NcRg",
  authDomain: "spa-dashboard-e8cde.firebaseapp.com",
  projectId: "spa-dashboard-e8cde",
  storageBucket: "spa-dashboard-e8cde.firebasestorage.app",
  messagingSenderId: "985773575993",
  appId: "1:985773575993:web:85a85d7c05f0f3790422e8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
