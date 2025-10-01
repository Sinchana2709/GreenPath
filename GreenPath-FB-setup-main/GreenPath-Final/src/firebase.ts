import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Read Firebase API key from Vite environment variables
const apiKeyFromEnv = import.meta?.env?.VITE_FIREBASE_API_KEY as string | undefined;

const firebaseConfig = {
  apiKey: apiKeyFromEnv,
  projectId: 'greenpath-9a7f8',
  storageBucket: 'greenpath-9a7f8.firebasestorage.app',
  messagingSenderId: '223498735725',
  appId: '1:223498735725:web:3d5e585c1883e1f6382f64',
  measurementId: 'G-JPY9354HKP',
};


let cachedApp: FirebaseApp | null = null;
let cachedMockAuth: Auth | null = null;
let cachedMockDb: Firestore | null = null;
let hasWarnedMissingApiKey = false;

export function getFirebaseApp(): FirebaseApp {
  if (cachedApp) return cachedApp;
  if (!firebaseConfig.apiKey) {
    if (import.meta.env.DEV && !hasWarnedMissingApiKey) {
      // Log once in development to avoid noisy console
      console.debug('VITE_FIREBASE_API_KEY not set. Using mock Firebase app (dev only).');
      hasWarnedMissingApiKey = true;
    }
    // Return a mock app object to prevent crashes
    cachedApp = {} as FirebaseApp;
    return cachedApp;
  }
  try {
    cachedApp = initializeApp(firebaseConfig);
    return cachedApp;
  } catch (e) {
    console.error('Failed to initialize Firebase app:', e);
    // Return mock app on error to prevent crashes
    cachedApp = {} as FirebaseApp;
    return cachedApp;
  }
}


export function getAuthInstance(): Auth {
  if (!firebaseConfig.apiKey) {
    // Return a stable singleton mock auth when Firebase is not configured
    if (!cachedMockAuth) {
      cachedMockAuth = {} as Auth;
    }
    return cachedMockAuth;
  }
  const app = getFirebaseApp();
  return getAuth(app);
}


export function getDb(): Firestore {
  if (!firebaseConfig.apiKey) {
    // Return a stable singleton mock Firestore when Firebase is not configured
    if (!cachedMockDb) {
      cachedMockDb = {} as Firestore;
    }
    return cachedMockDb;
  }
  const app = getFirebaseApp();
  return getFirestore(app);
}

export default getFirebaseApp;


