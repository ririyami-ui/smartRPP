// src/services/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, query, getDocs, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { getAnalytics } from "firebase/analytics"; // Import getAnalytics

// Konfigurasi Firebase Anda sebagai fallback
const fallbackFirebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: ""
};

// Variabel global yang disediakan oleh lingkungan Canvas
// Prioritaskan konfigurasi dari Canvas jika ada, jika tidak gunakan fallback
const firebaseConfig = typeof __firebase_config !== 'undefined'
  ? JSON.parse(__firebase_config)
  : fallbackFirebaseConfig;

const appId = typeof __app_id !== 'undefined' ? __app_id : firebaseConfig.projectId;
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let appInstance = null;
let authInstance = null;
let dbInstance = null;
let analyticsInstance = null; // Instance untuk Analytics
let currentUserId = null;
let authReadyPromise = null; // Promise untuk menandakan kapan autentikasi siap

/**
 * Menginisialisasi Firebase App, Auth, Firestore, dan Analytics.
 * Ini harus dipanggil sekali saat aplikasi dimulai.
 * @returns {Object} Objek yang berisi instance db, auth, dan fungsi getUserId, serta isAuthReady Promise.
 */
export const initFirebase = () => {
  if (!appInstance) {
    try {
      // Pastikan firebaseConfig memiliki apiKey
      if (!firebaseConfig || !firebaseConfig.apiKey) {
        throw new Error("Firebase configuration (API Key) tidak ditemukan atau tidak valid.");
      }

      appInstance = initializeApp(firebaseConfig);
      authInstance = getAuth(appInstance);
      dbInstance = getFirestore(appInstance);
      analyticsInstance = getAnalytics(appInstance); // Inisialisasi Analytics

      // Buat promise yang akan resolve ketika status autentikasi awal telah ditentukan
      authReadyPromise = new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(authInstance, async (user) => {
          if (user) {
            currentUserId = user.uid;
            console.log("Firebase Auth State Changed: User logged in. UID:", user.uid);
          } else {
            console.log("Firebase Auth State Changed: No user. Attempting anonymous sign-in or custom token.");
            try {
              if (initialAuthToken) {
                await signInWithCustomToken(authInstance, initialAuthToken);
                console.log("Signed in with custom token.");
              } else {
                await signInAnonymously(authInstance);
                console.log("Signed in anonymously.");
              }
              currentUserId = authInstance.currentUser?.uid; // Update userId setelah sign-in
              console.log("Current User ID after sign-in attempt:", currentUserId);
            } catch (e) {
              console.error("Firebase Auth Error during init/sign-in:", e);
              // Tidak melempar error di sini agar promise tetap resolve
            }
          }
          resolve(true); // Resolve the promise once auth state is determined
          unsubscribe(); // Hentikan listener setelah status awal ditentukan
        });
      });

    } catch (e) {
      console.error("Error initializing Firebase:", e);
      // Lempar error agar bisa ditangkap di App.jsx
      throw new Error("Gagal menginisialisasi Firebase: " + e.message);
    }
  }
  return {
    db: dbInstance,
    auth: authInstance,
    analytics: analyticsInstance, // Kembalikan instance analytics
    getUserId: () => currentUserId, // Fungsi untuk mendapatkan userId saat ini
    isAuthReady: authReadyPromise // Promise yang menandakan kesiapan autentikasi
  };
};

/**
 * Menyimpan data RPP ke Firestore.
 * @param {Object} rppData - Objek data RPP yang akan disimpan.
 */
export const saveRppToFirestore = async (rppData) => {
  if (!dbInstance) {
    throw new Error("Firestore DB instance tidak tersedia. Panggil initFirebase terlebih dahulu.");
  }
  if (!authReadyPromise) {
    throw new Error("Firebase Auth belum siap. Panggil initFirebase terlebih dahulu.");
  }

  await authReadyPromise; // Pastikan autentikasi sudah selesai sebelum menyimpan

  // Pastikan currentUserId sudah ada setelah authReadyPromise selesai
  if (!currentUserId) {
    // Ini adalah fallback jika ada skenario edge case di mana currentUserId masih null
    // setelah authReadyPromise, meskipun seharusnya tidak.
    currentUserId = authInstance.currentUser?.uid || crypto.randomUUID();
    console.warn("currentUserId was null after authReadyPromise in saveRppToFirestore, re-evaluating. New ID:", currentUserId);
  }

  console.log("--- Firestore Write Debug Info ---");
  console.log("App ID:", appId);
  console.log("Current User ID (from service):", currentUserId);
  console.log("Auth Current User UID (from auth.currentUser):", authInstance.currentUser?.uid);
  console.log("Is auth.currentUser authenticated?", !!authInstance.currentUser);
  console.log("Target Firestore Collection Path:", `artifacts/${appId}/users/${currentUserId}/rpps`);
  console.log("--- End Firestore Write Debug Info ---");

  const userRppsCollectionRef = collection(dbInstance, `artifacts/${appId}/users/${currentUserId}/rpps`);
  await addDoc(userRppsCollectionRef, rppData);
};

/**
 * Mengambil riwayat RPP untuk pengguna tertentu dari subcollection yang aman.
 * @param {string} userId - ID pengguna yang RPP-nya akan diambil.
 * @returns {Promise<Array>} - Sebuah promise yang resolve dengan array objek RPP.
 */
export const getRppsForUser = async (userId) => {
  if (!dbInstance || !userId) {
    console.error("Firestore DB tidak diinisialisasi atau userId tidak ada");
    return [];
  }

  // Path ini HARUS sama dengan path yang digunakan saat menyimpan di saveRppToFirestore.
  // Ini memastikan kita hanya mengambil data dari subcollection milik pengguna yang sedang login,
  // sehingga data pengguna lain tidak akan pernah bisa diakses.
  const userRppsCollectionPath = `artifacts/${appId}/users/${userId}/rpps`;
  const rppsCollectionRef = collection(dbInstance, userRppsCollectionPath);

  // Mengurutkan RPP berdasarkan waktu pembuatan, dari yang terbaru.
  const q = query(rppsCollectionRef, orderBy("timestamp", "desc"));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

/**
 * Menghapus dokumen RPP dari Firestore berdasarkan ID pengguna dan ID RPP.
 * @param {string} userId - ID pengguna.
 * @param {string} rppId - ID dokumen RPP yang akan dihapus.
 */
export const deleteRppFromFirestore = async (userId, rppId) => {
  if (!dbInstance || !userId || !rppId) {
    throw new Error("Firestore DB tidak diinisialisasi, atau userId/rppId tidak ada.");
  }
  const rppDocPath = `artifacts/${appId}/users/${userId}/rpps/${rppId}`;
  const rppDocRef = doc(dbInstance, rppDocPath);
  await deleteDoc(rppDocRef);
};
