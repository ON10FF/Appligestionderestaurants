import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed } from 'lucide-react';
import { motion } from 'motion/react';

export default function LoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      let userCredential;
      if (isSignUp) {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Create initial restaurant doc
        await setDoc(doc(db, 'restaurants', userCredential.user.uid), {
          name: "Mon Restaurant",
          ownerId: userCredential.user.uid,
          isOpen: true,
          deliveryZones: [],
          taxRate: 0,
        });
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      }
      navigate('/manager');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const resDoc = await getDoc(doc(db, 'restaurants', result.user.uid));
      if (!resDoc.exists()) {
        await setDoc(doc(db, 'restaurants', result.user.uid), {
          name: result.user.displayName + "'s Restaurant" || "Mon Restaurant",
          ownerId: result.user.uid,
          isOpen: true,
          deliveryZones: [],
          taxRate: 0,
        });
      }
      navigate('/manager');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md glass-effect p-10 rounded-[3rem] shadow-2xl shadow-green-900/10 border-white/40"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-20 h-20 bg-[#0d2a1d] rounded-[2rem] flex items-center justify-center mb-6 text-[#22c55e] shadow-xl shadow-green-900/20 border border-white/10">
            <UtensilsCrossed size={40} />
          </div>
          <h1 className="text-3xl font-black text-[#1a1a1a] tracking-tight italic">RestoPro Sénégal</h1>
          <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mt-3">Système de gestion hôtelière</p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl text-xs font-bold mb-6 flex items-center gap-3"
          >
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            {error}
          </motion.div>
        )}

        <form onSubmit={handleAuth} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Identifiant Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 bg-white/60 border border-white/60 rounded-2xl focus:ring-2 focus:ring-[#22c55e] outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 transition-all shadow-sm"
              placeholder="votre@email.com"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Mot de passe</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-4 bg-white/60 border border-white/60 rounded-2xl focus:ring-2 focus:ring-[#22c55e] outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 transition-all shadow-sm"
              placeholder="••••••••"
              required
            />
          </div>
          <button 
            type="submit"
            className="w-full bg-[#0d2a1d] text-white p-5 rounded-2xl font-bold uppercase tracking-[0.15em] text-xs hover:bg-black transition-all active:scale-95 shadow-xl shadow-green-900/20 mt-4"
          >
            {isSignUp ? "Créer l'établissement" : "Accéder au tableau de bord"}
          </button>
        </form>

        <div className="mt-8 flex flex-col gap-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-black/5"></span></div>
            <div className="relative flex justify-center text-[8px] font-black uppercase tracking-[0.3em]"><span className="bg-white/40 backdrop-blur-md px-4 text-gray-400">Authentification Tiers</span></div>
          </div>

          <button 
            onClick={signInWithGoogle}
            className="w-full bg-white/80 backdrop-blur-sm border border-white p-4 rounded-2xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-white transition-all active:scale-95 shadow-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/layout/google.png" className="w-5 h-5" alt="Google" />
            Compte Google
          </button>

          <button 
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-[10px] text-[#0d2a1d] font-black uppercase tracking-[0.2em] hover:text-[#22c55e] transition-colors text-center"
          >
            {isSignUp ? "Déjà membre ? Identification" : "Nouveau ? Enregistrez votre resto"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
