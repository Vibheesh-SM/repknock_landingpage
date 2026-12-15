import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD8VNtmBweTNjTrvdFbM7P09LLS6SCjGeI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'repknock-enrollment.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://repknock-enrollment-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'repknock-enrollment',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'repknock-enrollment.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '815324769691',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:815324769691:web:abd9981902218c9475c53e',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-6F0MEX1N5R',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let analyticsInitStarted = false;
let analyticsInstance: Analytics | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    return null;
  }

  if (!app) {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }

  if (!analyticsInitStarted && firebaseConfig.measurementId && typeof window !== 'undefined') {
    analyticsInitStarted = true;
    void isAnalyticsSupported()
      .then((supported) => {
        if (supported && app && !analyticsInstance) {
          analyticsInstance = getAnalytics(app);
        }
      })
      .catch(() => {
        // Ignore analytics initialization errors in restricted browsers
      });
  }

  return app;
}

export function getFirebaseAuth(): Auth | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) {
    return null;
  }
  if (!auth) {
    auth = getAuth(firebaseApp);
  }
  return auth;
}

export function getFirebaseDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) {
    return null;
  }
  if (!db) {
    db = getFirestore(firebaseApp);
  }
  return db;
}
