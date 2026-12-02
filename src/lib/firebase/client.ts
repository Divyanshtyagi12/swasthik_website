import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
   apiKey: "AIzaSyBi5VaMwBbGSn2i9yoabLOz4YMk0FSAtAg",
  authDomain: "healthplatform-41b48.firebaseapp.com",
  projectId: "healthplatform-41b48",
  storageBucket: "healthplatform-41b48.firebasestorage.app",
  messagingSenderId: "411560500929",
  appId: "1:411560500929:web:fee73482720a85b394be40",
  measurementId: "G-8GSWJPTRFH"
};

const app = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;