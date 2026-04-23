import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  EyeOff, 
  Eye,
  GripVertical,
  Utensils
} from 'lucide-react';
import { collection, onSnapshot, query, addDoc, updateDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Category, MenuItem } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function MenuManager() {
  const { restaurant } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    if (!restaurant) return;

    const catsRef = collection(db, 'restaurants', restaurant.id, 'categories');
    const itemsRef = collection(db, 'restaurants', restaurant.id, 'menu_items');

    const unsubCats = onSnapshot(query(catsRef, orderBy('order', 'asc')), (snap) => {
      setCategories(snap.docs.map(d => ({ id: d.id, ...d.data() } as Category)));
    });

    const unsubItems = onSnapshot(itemsRef, (snap) => {
      setMenuItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem)));
    });

    setLoading(false);
    return () => { unsubCats(); unsubItems(); };
  }, [restaurant]);

  const addCategory = async () => {
    if (!newCategoryName || !restaurant) return;
    await addDoc(collection(db, 'restaurants', restaurant.id, 'categories'), {
      name: newCategoryName,
      restaurantId: restaurant.id,
      order: categories.length
    });
    setNewCategoryName('');
    setShowCategoryModal(false);
  };

  const toggleAvailability = async (item: MenuItem) => {
    if (!restaurant) return;
    await updateDoc(doc(db, 'restaurants', restaurant.id, 'menu_items', item.id), {
      isAvailable: !item.isAvailable
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Rechercher un plat..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-white rounded-2xl text-sm outline-none focus:ring-2 focus:ring-[#22c55e] shadow-sm"
            />
          </div>
          <div className="flex gap-4">
             <button 
               onClick={() => setShowCategoryModal(true)}
               className="bg-white/60 backdrop-blur-md border border-white text-[#1a1a1a] px-6 py-3 rounded-2xl font-bold text-sm hover:bg-white transition-colors shadow-sm"
             >
               + Nouvelle Catégorie
             </button>
             <button className="bg-[#22c55e] text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-xl shadow-green-600/20 hover:opacity-90 transition-opacity flex items-center gap-2">
               <Plus size={18} />
               Ajouter un Plat
             </button>
          </div>
        </div>

        {categories.map((cat) => (
          <div key={cat.id} className="space-y-4">
             <div className="flex items-center gap-3 group">
               <GripVertical size={18} className="text-gray-300 cursor-move opacity-0 group-hover:opacity-100 transition-opacity" />
               <h3 className="text-xl font-bold text-[#1a1a1a] tracking-tight">{cat.name}</h3>
               <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest bg-black/5 px-2 py-0.5 rounded-full">
                 {menuItems.filter(i => i.categoryId === cat.id).length} Articles
               </span>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-[#1a1a1a]">
               {menuItems.filter(i => i.categoryId === cat.id).map((item) => (
                 <motion.div 
                   layout
                   key={item.id} 
                   className={cn(
                     "glass-effect p-5 rounded-3xl hover:shadow-lg transition-all relative overflow-hidden group/item",
                     !item.isAvailable && "opacity-60 grayscale-[0.8]"
                   )}
                 >
                   <div className="flex gap-4">
                      <div className="w-20 h-20 bg-black/5 rounded-2xl shrink-0 overflow-hidden relative">
                        {item.photoUrl ? (
                          <img src={item.photoUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#22c55e]">
                            <Utensils size={32} />
                          </div>
                        )}
                        {!item.isAvailable && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-bold text-[10px] uppercase">
                            Stock Épuisé
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                         <h4 className="font-bold text-base leading-tight mb-1 truncate">{item.name}</h4>
                         <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed font-medium uppercase tracking-tight">
                           {item.description || 'Spécialité sénégalaise.'}
                         </p>
                         <div className="mt-3 flex items-center justify-between">
                            <span className="font-bold text-[#22c55e]">{formatCurrency(item.price)}</span>
                            <div className="flex gap-1">
                               <button 
                                 onClick={() => toggleAvailability(item)}
                                 className="p-2 hover:bg-white/60 rounded-xl transition-colors text-gray-400 hover:text-[#22c55e]"
                                 title={item.isAvailable ? "Rupture de Stock" : "Remettre en Stock"}
                               >
                                 {item.isAvailable ? <Eye size={16} /> : <EyeOff size={16} />}
                               </button>
                               <button className="p-2 hover:bg-white/60 rounded-xl transition-colors text-gray-400 hover:text-blue-600" title="Modifier">
                                 <Edit2 size={16} />
                               </button>
                            </div>
                         </div>
                      </div>
                   </div>
                 </motion.div>
               ))}
               
               <button className="glass-effect border-2 border-dashed border-white/60 rounded-3xl p-8 flex flex-col items-center justify-center text-gray-400 hover:border-[#22c55e] hover:text-[#22c55e] transition-all group/add">
                  <div className="w-12 h-12 rounded-2xl bg-white/40 flex items-center justify-center mb-3 group-hover/add:bg-[#22c55e]/10">
                    <Plus size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Ajouter - {cat.name}</span>
               </button>
             </div>
          </div>
        ))}

        {categories.length === 0 && !loading && (
          <div className="h-96 flex flex-col items-center justify-center text-center p-8 bg-white rounded-[40px] border border-dashed border-gray-200">
             <div className="w-20 h-20 bg-[#f5f5f0] text-gray-300 rounded-full flex items-center justify-center mb-6">
               <Utensils size={40} />
             </div>
             <h3 className="text-2xl font-serif mb-2">Votre menu est vide</h3>
             <p className="text-gray-400 max-w-xs mb-8">
               Commencez par créer une catégorie (ex: Plats de résistance) pour ajouter vos premiers délices.
             </p>
             <button 
               onClick={() => setShowCategoryModal(true)}
               className="bg-[#5A5A40] text-white px-8 py-4 rounded-2xl font-bold shadow-lg shadow-[#5A5A40]/20"
             >
               Créer ma première catégorie
             </button>
          </div>
        )}
      </div>

      {/* Category Modal */}
      <AnimatePresence>
        {showCategoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/20 backdrop-blur-sm"
               onClick={() => setShowCategoryModal(false)}
             />
             <motion.div 
               initial={{ opacity: 0, scale: 0.95, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.95, y: 20 }}
               className="bg-white w-full max-w-md p-8 rounded-[40px] shadow-2xl relative z-10"
             >
                <h3 className="text-2xl font-serif mb-6 text-[#1a1a1a]">Nouvelle Catégorie</h3>
                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 mb-2 block">Nom de la catégorie</label>
                    <input 
                      type="text" 
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="ex: Entrées, Grillades, Boissons..."
                      className="w-full p-4 bg-[#f5f5f0] border-none rounded-2xl outline-none focus:ring-2 focus:ring-[#5A5A40]"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setShowCategoryModal(false)}
                      className="flex-1 bg-gray-100 text-gray-500 p-4 rounded-2xl font-bold transition-colors"
                    >
                      Annuler
                    </button>
                    <button 
                      onClick={addCategory}
                      className="flex-1 bg-[#5A5A40] text-white p-4 rounded-2xl font-bold shadow-lg shadow-[#5A5A40]/20 transition-opacity hover:opacity-90"
                    >
                      Créer
                    </button>
                  </div>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}

function cn(...inputs: any) {
  return inputs.filter(Boolean).join(' ');
}
