
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyClq8-N0FgrxgHMEY8-WDkUMs1xtyxCOJ8",
  authDomain: "ministock-examen-d45b7.firebaseapp.com",
  projectId: "ministock-examen-d45b7",
  storageBucket: "ministock-examen-d45b7.firebasestorage.app",
  messagingSenderId: "98349923619",
  appId: "1:98349923619:web:e055a887df40a75aa12096"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);