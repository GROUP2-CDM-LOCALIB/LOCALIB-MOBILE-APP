// // Import the functions you need from the SDKs you need
// import { initializeApp } from "firebase/app";
// import { getReactNativePersistence, initializeAuth } from "firebase/auth";
// import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
// // TODO: Add SDKs for Firebase products that you want to use
// // https://firebase.google.com/docs/web/setup#available-libraries

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  Auth,
} from "firebase/auth";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDSw6oFRONZWKQo5kdmCumW1Qb_YUxGTJg",
  authDomain: "localib-cb109.firebaseapp.com",
  projectId: "localib-cb109",
  storageBucket: "localib-cb109.firebasestorage.app",
  messagingSenderId: "771982283407",
  appId: "1:771982283407:web:aaeb26e8f0513f7696d6fa"
};

// Reuse the existing Firebase app if it's already running
export const app =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Reuse existing Auth on Fast Refresh instead of crashing
let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;






