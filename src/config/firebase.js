// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCNpilCjaZRNCYooiUtTZuxWrB1piflTT8",
  authDomain: "home-mall-108f1.firebaseapp.com",
  projectId: "home-mall-108f1",
  storageBucket: "home-mall-108f1.firebasestorage.app",
  messagingSenderId: "660330155654",
  appId: "1:660330155654:web:1907b03bc89791e75dcb07",
  measurementId: "G-D36DRB39EL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
