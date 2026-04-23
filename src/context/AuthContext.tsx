import { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Restaurant } from '../types';

interface AuthContextType {
  user: User | null;
  restaurant: Restaurant | null;
  loading: boolean;
  refreshRestaurant: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  restaurant: null,
  loading: true,
  refreshRestaurant: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRestaurant = async (uid: string) => {
    try {
      // For MVP, one user = one restaurant. We look for a restaurant where ownerId == uid
      // In a real app, you might have a many-to-many or a dedicated lookup
      // Here we assume the restaurant ID is the same as UID for simplicity or we fetch by ownerId
      // Actually, let's just fetch doc from 'restaurants' with id = 'default' or similar if it already exists
      // or we use a collectionGroup query. For now, let's try to get a doc directly for simplicity.
      const resDoc = await getDoc(doc(db, 'restaurants', uid));
      if (resDoc.exists()) {
        setRestaurant({ id: resDoc.id, ...resDoc.data() } as Restaurant);
      } else {
        setRestaurant(null);
      }
    } catch (error) {
      console.error("Error fetching restaurant:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        await fetchRestaurant(user.uid);
      } else {
        setRestaurant(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const refreshRestaurant = async () => {
    if (user) await fetchRestaurant(user.uid);
  };

  return (
    <AuthContext.Provider value={{ user, restaurant, loading, refreshRestaurant }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
