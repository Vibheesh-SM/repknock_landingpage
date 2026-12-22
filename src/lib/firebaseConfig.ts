/**
 * The Firebase project's web configuration, public by design. No imports and no side effects: the admin
 * page makes an app of its own from it without loading anything else of the public site.
 */
export const firebaseConfig = {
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
