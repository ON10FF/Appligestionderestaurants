import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId: string;
    email: string;
    emailVerified: boolean;
    isAnonymous: boolean;
    providerInfo: { providerId: string; displayName: string; email: string; }[];
  }
}

export function handleFirestoreError(error: any, operationType: any, path: string | null = null): never {
  const userInfo = auth.currentUser;
  const errorInfo: FirestoreErrorInfo = {
    error: error.message || 'Unknown Firestore error',
    operationType,
    path,
    authInfo: {
      userId: userInfo?.uid || 'anonymous',
      email: userInfo?.email || 'N/A',
      emailVerified: userInfo?.emailVerified || false,
      isAnonymous: userInfo?.isAnonymous || true,
      providerInfo: userInfo?.providerData.map(p => ({
        providerId: p.providerId,
        displayName: p.displayName || 'N/A',
        email: p.email || 'N/A',
      })) || [],
    }
  };
  throw new Error(JSON.stringify(errorInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firebase connection successful");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    } else {
        console.log("Firebase connection test performed");
    }
  }
}

// Only run test in development
if (process.env.NODE_ENV !== 'production') {
    testConnection();
}
