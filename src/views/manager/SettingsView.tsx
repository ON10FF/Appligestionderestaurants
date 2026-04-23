import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { 
  Save, 
  MapPin, 
  Phone, 
  Smartphone,
  QrCode,
  Store,
  Clock,
  Trash2,
  Plus
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

export default function SettingsView() {
  const { restaurant, refreshRestaurant } = useAuth();
  const [formData, setFormData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (restaurant) {
      setFormData({ ...restaurant });
    }
  }, [restaurant]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurant) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'restaurants', restaurant.id), {
        ...formData,
        updatedAt: new Date().toISOString()
      });
      await refreshRestaurant();
      setMessage('Paramètres enregistrés avec succès !');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Erreur lors de l\'enregistrement.');
    } finally {
      setLoading(false);
    }
  };

  const addZone = () => {
    setFormData((prev: any) => ({
      ...prev,
      deliveryZones: [...(prev.deliveryZones || []), { name: '', fee: 0 }]
    }));
  };

  const removeZone = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      deliveryZones: prev.deliveryZones.filter((_: any, i: number) => i !== idx)
    }));
  };

  if (!formData) return null;

  return (
    <DashboardLayout>
      <form onSubmit={handleSave} className="max-w-4xl mx-auto space-y-8 pb-12">
        {message && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-green-50 text-green-600 rounded-2xl text-center font-bold text-sm"
          >
            {message}
          </motion.div>
        )}

        {/* Section: General */}
        <section className="glass-effect p-8 rounded-[32px] shadow-sm space-y-8">
           <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-[#0d2a1d] text-[#22c55e] rounded-2xl flex items-center justify-center">
               <Store size={24} />
             </div>
             <div>
                <h2 className="text-xl font-bold tracking-tight">Paramètres du Restaurant</h2>
                <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 leading-none">Identité et contact</p>
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
             <div className="space-y-2">
               <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 pl-2">Nom de l'établissement</label>
               <input 
                 type="text" 
                 value={formData.name}
                 onChange={(e) => setFormData({...formData, name: e.target.value})}
                 className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-[#22c55e] shadow-sm transition-all focus:bg-white"
               />
             </div>
             <div className="space-y-2">
               <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 pl-2">Ligne Directe</label>
               <input 
                 type="text" 
                 value={formData.phone || ''}
                 onChange={(e) => setFormData({...formData, phone: e.target.value})}
                 className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-[#22c55e] shadow-sm transition-all focus:bg-white"
               />
             </div>
             <div className="md:col-span-2 space-y-2">
               <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 pl-2">Siège Social / Adresse</label>
               <input 
                 type="text" 
                 value={formData.address || ''}
                 onChange={(e) => setFormData({...formData, address: e.target.value})}
                 className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-[#22c55e] shadow-sm transition-all focus:bg-white"
               />
             </div>
           </div>
        </section>

        {/* Section: Payment */}
        <section className="glass-effect p-8 rounded-[32px] shadow-sm space-y-8">
           <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-[#f97316]/10 text-[#f97316] rounded-2xl flex items-center justify-center">
               <Smartphone size={24} />
             </div>
             <div>
                <h2 className="text-xl font-bold tracking-tight text-[#1a1a1a]">Mobile Money (XOF)</h2>
                <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 leading-none">Wave & Orange Money</p>
             </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-4">
             <div className="space-y-6">
               <div className="flex items-center gap-3 p-4 bg-blue-500 rounded-2xl text-white shadow-lg shadow-blue-500/20">
                 <QrCode size={20} />
                 <span className="font-bold text-sm tracking-widest leading-none">CONFIG WAVE</span>
               </div>
               <div className="space-y-4">
                 <div className="space-y-2">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 pl-2">Mobile Wave Business</label>
                   <input 
                     type="text" 
                     value={formData.waveNumber || ''}
                     onChange={(e) => setFormData({...formData, waveNumber: e.target.value})}
                     className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                   />
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 pl-2">Asset QR Code (URL Image)</label>
                   <input 
                     type="text" 
                     value={formData.waveQrUrl || ''}
                     onChange={(e) => setFormData({...formData, waveQrUrl: e.target.value})}
                     placeholder="https://..."
                     className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                   />
                 </div>
               </div>
             </div>

             <div className="space-y-6">
               <div className="flex items-center gap-3 p-4 bg-orange-500 rounded-2xl text-white shadow-lg shadow-orange-500/20">
                 <QrCode size={20} />
                 <span className="font-bold text-sm tracking-widest leading-none">CONFIG ORANGE</span>
               </div>
               <div className="space-y-4">
                 <div className="space-y-2">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 pl-2">Mobile OM Business</label>
                   <input 
                     type="text" 
                     value={formData.orangeMoneyNumber || ''}
                     onChange={(e) => setFormData({...formData, orangeMoneyNumber: e.target.value})}
                     className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 shadow-sm"
                   />
                 </div>
                  <div className="space-y-2">
                   <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 pl-2">Asset QR Code (URL Image)</label>
                   <input 
                     type="text" 
                     value={formData.orangeQrUrl || ''}
                     onChange={(e) => setFormData({...formData, orangeQrUrl: e.target.value})}
                     placeholder="https://..."
                     className="w-full p-4 bg-white/40 border border-white rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 shadow-sm"
                   />
                 </div>
               </div>
             </div>
           </div>
        </section>

        {/* Section: Delivery */}
        <section className="glass-effect p-8 rounded-[32px] shadow-sm space-y-8">
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
               <div className="w-12 h-12 bg-[#22c55e]/10 text-[#22c55e] rounded-2xl flex items-center justify-center">
                 <MapPin size={24} />
               </div>
               <div>
                  <h2 className="text-xl font-bold tracking-tight text-[#1a1a1a]">Logistique Livraison</h2>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 leading-none">Zones et tarification</p>
               </div>
             </div>
             <button 
               type="button" 
               onClick={addZone}
               className="bg-[#22c55e] text-white px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 shadow-lg shadow-green-500/10"
             >
               + Ajouter
             </button>
           </div>

           <div className="space-y-3 pt-2">
              {formData.deliveryZones?.map((zone: any, idx: number) => (
                <div key={idx} className="flex gap-4 items-end p-4 bg-white/40 border border-white rounded-2xl shadow-sm">
                   <div className="flex-1 space-y-2">
                      <label className="text-[8px] uppercase tracking-widest font-bold text-gray-400 pl-2">Nom de la Zone (Dakar...)</label>
                      <input 
                        type="text" 
                        value={zone.name}
                        onChange={(e) => {
                          const newZones = [...formData.deliveryZones];
                          newZones[idx].name = e.target.value;
                          setFormData({...formData, deliveryZones: newZones});
                        }}
                        className="w-full p-3 bg-white/60 border border-white rounded-xl outline-none focus:bg-white transition-all text-sm font-semibold"
                      />
                   </div>
                   <div className="w-32 space-y-2">
                      <label className="text-[8px] uppercase tracking-widest font-bold text-gray-400 pl-2">Frais (F)</label>
                      <input 
                        type="number" 
                        value={zone.fee}
                        onChange={(e) => {
                          const newZones = [...formData.deliveryZones];
                          newZones[idx].fee = Number(e.target.value);
                          setFormData({...formData, deliveryZones: newZones});
                        }}
                        className="w-full p-3 bg-white/60 border border-white rounded-xl outline-none focus:bg-white transition-all text-sm font-bold text-[#22c55e] text-center"
                      />
                   </div>
                   <button 
                     type="button"
                     onClick={() => removeZone(idx)}
                     className="p-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                   >
                     <Trash2 size={18} />
                   </button>
                </div>
              ))}
              {(!formData.deliveryZones || formData.deliveryZones.length === 0) && (
                <div className="text-center py-10 opacity-40">
                   <p className="text-xs font-bold uppercase tracking-widest">Aucune zone logistique configurée</p>
                </div>
              )}
           </div>
        </section>

        {/* Floating Save Button */}
        <div className="fixed bottom-10 right-10 z-50">
           <button 
             type="submit"
             disabled={loading}
             className="bg-[#1a1a1a] text-white px-10 py-5 rounded-2xl font-bold shadow-2xl flex items-center gap-3 hover:scale-[1.03] active:scale-95 transition-all disabled:opacity-50 border border-white/10"
           >
             <Save size={20} className="text-[#22c55e]" />
             {loading ? 'SYNCHRONISATION...' : 'ENREGISTRER LES PARAMÈTRES'}
           </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
