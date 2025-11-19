// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDk_Wg5q0K0ZDv1H456uSWntOtWxJzi8Ak",
  authDomain: "hsinchu-policy-hackthon.firebaseapp.com",
  projectId: "hsinchu-policy-hackthon",
  storageBucket: "hsinchu-policy-hackthon.firebasestorage.app",
  messagingSenderId: "42790771222",
  appId: "1:42790771222:web:a4d5f9bc1d784875163337",
  measurementId: "G-6VGNLNYJ56"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
<<<<<<< HEAD
const analytics = getAnalytics(app);
=======
const analytics = getAnalytics(app);
>>>>>>> a14906d92319955c345739b2f53a1e1369ead382
