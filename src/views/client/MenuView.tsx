import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Search, 
  ChevronRight, 
  Plus, 
  Minus, 
  X,
  Clock,
  MapPin,
  Utensils
} from 'lucide-react';
import { collection, onSnapshot, query, doc, getDoc, addDoc, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Restaurant, Category, MenuItem } from '../../types';
import { formatCurrency, cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function MenuView() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<{item: MenuItem, quantity: number}[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [serviceType, setServiceType] = useState<'on_site' | 'takeaway' | 'delivery'>('on_site');
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '', address: '', table: '' });

  useEffect(() => {
    if (!restaurantId) return;

    const fetchRestaurant = async () => {
      const resDoc = await getDoc(doc(db, 'restaurants', restaurantId));
      if (resDoc.exists()) {
        setRestaurant({ id: resDoc.id, ...resDoc.data() } as Restaurant);
      }
    };

    const categoriesRef = collection(db, 'restaurants', restaurantId, 'categories');
    const itemsRef = collection(db, 'restaurants', restaurantId, 'menu_items');

    const unsubCats = onSnapshot(query(categoriesRef, orderBy('order', 'asc')), (snap) => {
      const cats = snap.docs.map(d => ({ id: d.id, ...d.data() } as Category));
      setCategories(cats);
      if (cats.length > 0 && !activeCategory) setActiveCategory(cats[0].id);
    });

    const unsubItems = onSnapshot(itemsRef, (snap) => {
      setMenuItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem)));
    });

    fetchRestaurant();
    setLoading(false);
    return () => { unsubCats(); unsubItems(); };
  }, [restaurantId]);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.item.id === item.id);
      if (existing) {
        return prev.map(i => i.item.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.item.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map(i => i.item.id === itemId ? { ...i, quantity: i.quantity - 1 } : i);
      }
      return prev.filter(i => i.item.id !== itemId);
    });
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, i) => sum + (i.item.price * i.quantity), 0);
  }, [cart]);

  const placeOrder = async () => {
    if (!restaurantId || cart.length === 0) return;
    try {
      const orderData = {
        restaurantId,
        items: cart.map(c => ({
          id: c.item.id,
          name: c.item.name,
          price: c.item.price,
          quantity: c.quantity
        })),
        total: cartTotal,
        status: 'pending',
        serviceType,
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone,
        deliveryAddress: serviceType === 'delivery' ? customerInfo.address : null,
        tableNumber: serviceType === 'on_site' ? customerInfo.table : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      const docRef = await addDoc(collection(db, 'restaurants', restaurantId, 'orders'), orderData);
      navigate(`/order/${docRef.id}?restaurant=${restaurantId}`);
    } catch (error) {
      console.error(error);
      alert("Erreur lors de la commande.");
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg">
      <div className="w-12 h-12 border-4 border-[#22c55e] border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
  
  if (!restaurant) return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg font-bold uppercase tracking-widest text-gray-400">
      Restaurant non trouvé.
    </div>
  );

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="glass-header sticky top-0 z-40 p-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#0d2a1d] text-[#22c55e] border border-white/20 rounded-xl flex items-center justify-center font-bold shadow-lg shadow-green-900/10">
                {restaurant?.name?.charAt(0) || 'R'}
              </div>
              <div>
                <h1 className="font-bold text-[#1a1a1a] leading-none tracking-tight">{restaurant?.name || 'Chargement...'}</h1>
                <div className="flex items-center gap-1 mt-1">
                   <div className={cn("w-1.5 h-1.5 rounded-full", restaurant?.isOpen ? "bg-[#22c55e]" : "bg-red-500")}></div>
                   <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{restaurant?.isOpen ? 'Ouvert' : 'Fermé'}</span>
                </div>
              </div>
           </div>
           <button className="p-3 bg-white/60 rounded-full border border-white shadow-sm active:scale-90 transition-transform">
             <Search size={18} className="text-gray-400" />
           </button>
        </div>
      </header>

      {/* Hero / Info */}
      <div className="max-w-md mx-auto p-4 space-y-4">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect p-6 rounded-[2.5rem] space-y-4 shadow-xl shadow-green-900/5"
        >
           <div className="flex items-start gap-4">
              <div className="w-20 h-20 bg-white rounded-2xl border border-white shrink-0 overflow-hidden shadow-sm relative">
                 <img src={restaurant?.logoUrl || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=200"} alt="Logo" className="w-full h-full object-cover" />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
              <div className="flex-1 py-1">
                 <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold text-[#22c55e] bg-[#22c55e]/10 px-2 py-0.5 rounded-full uppercase tracking-widest">Favori local</span>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest flex items-center gap-1">
                      <Clock size={12} /> 25-40 min
                    </p>
                 </div>
                 <p className="text-[#1a1a1a] text-xs font-bold leading-relaxed flex items-start gap-2">
                   <MapPin size={12} className="shrink-0 text-gray-400 mt-0.5" />
                   {restaurant?.address || 'Dakar, Sénégal'}
                 </p>
              </div>
           </div>
        </motion.div>

        {/* Category Bar - Sticky */}
        <div className="sticky top-20 z-30 py-2 -mx-4 px-4 overflow-x-auto bg-brand-bg/60 backdrop-blur-md flex gap-2 no-scrollbar">
           {categories.map((cat) => (
             <button 
               key={cat.id}
               onClick={() => {
                 setActiveCategory(cat.id);
                 document.getElementById(`cat-${cat.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
               }}
               className={cn(
                 "px-6 py-2.5 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border whitespace-nowrap",
                 activeCategory === cat.id 
                   ? "bg-[#0d2a1d] text-white border-[#0d2a1d] shadow-lg shadow-green-900/10" 
                   : "bg-white/60 text-[#1a1a1a]/40 border-white hover:bg-white"
               )}
             >
               {cat.name}
             </button>
           ))}
        </div>

        {/* Menu List */}
        <div className="space-y-12 pt-4">
           {categories.map((cat) => (
             <section key={cat.id} id={`cat-${cat.id}`} className="space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <div className="w-1 h-4 bg-[#22c55e] rounded-full" />
                  <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-[#1a1a1a]/30">{cat.name}</h2>
                  <div className="h-px bg-black/5 flex-1" />
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                   {menuItems.filter(i => i.categoryId === cat.id).map((item) => (
                     <motion.div 
                       initial={{ opacity: 0, y: 10 }}
                       whileInView={{ opacity: 1, y: 0 }}
                       viewport={{ once: true }}
                       key={item.id}
                       className={cn(
                         "glass-effect p-4 rounded-[2.5rem] flex gap-4 transition-all active:scale-[0.98] group relative",
                         !item.isAvailable && "opacity-60 grayscale-[0.8]"
                       )}
                     >
                        <div className="w-24 h-24 bg-black/5 rounded-[1.5rem] overflow-hidden shrink-0 relative">
                           {item.photoUrl ? (
                             <img src={item.photoUrl} alt={item.name} className="w-full h-full object-cover" />
                           ) : (
                             <div className="w-full h-full flex items-center justify-center text-[#22c55e]">
                               <Utensils size={32} />
                             </div>
                           )}
                           {!item.isAvailable && (
                             <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-bold text-[8px] uppercase tracking-widest text-center px-2">
                               Épuisé
                             </div>
                           )}
                        </div>
                        <div className="flex-1 flex flex-col justify-between py-1">
                           <div>
                             <h4 className="font-bold text-base leading-tight text-[#1a1a1a]">{item.name}</h4>
                             <p className="text-[10px] text-gray-500 mt-1 line-clamp-2 leading-relaxed font-medium uppercase tracking-tight">{item.description || 'Spécialité maison'}</p>
                           </div>
                           <div className="flex justify-between items-center mt-2">
                              <span className="font-bold text-[#22c55e] text-lg">{formatCurrency(item.price)}</span>
                              {item.isAvailable && (
                                <button 
                                  onClick={() => addToCart(item)}
                                  className="w-10 h-10 bg-[#0d2a1d] text-white rounded-2xl flex items-center justify-center shadow-lg shadow-green-900/10 active:bg-black transition-colors"
                                >
                                  <Plus size={20} />
                                </button>
                              )}
                           </div>
                        </div>
                     </motion.div>
                   ))}
                </div>
             </section>
           ))}
        </div>
      </div>

      {/* Floating Cart Button */}
      <AnimatePresence>
        {cart.length > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 p-4 z-40"
          >
             <div className="max-w-md mx-auto">
                <button 
                  onClick={() => setIsCartOpen(true)}
                  className="w-full bg-[#0d2a1d] text-white p-5 rounded-[2.5rem] flex items-center justify-between shadow-2xl shadow-green-900/30 active:scale-95 transition-all border border-white/20"
                >
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#22c55e] rounded-2xl flex items-center justify-center shadow-inner">
                        <ShoppingBag size={20} />
                      </div>
                      <div className="text-left leading-none">
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-1 text-white/60">Panier • {cart.reduce((s, i) => s + i.quantity, 0)} articles</p>
                        <p className="font-bold text-base tracking-tight">Commander maintenant</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <span className="text-xl font-black">{formatCurrency(cartTotal)}</span>
                      <ChevronRight size={20} className="text-[#22c55e]" />
                   </div>
                </button>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-black/60 backdrop-blur-md"
               onClick={() => setIsCartOpen(false)}
             />
             <motion.div 
               initial={{ y: '100%' }}
               animate={{ y: 0 }}
               exit={{ y: '100%' }}
               className="relative glass-header rounded-t-[3rem] max-h-[95vh] flex flex-col p-8 overflow-y-auto w-full max-w-lg mx-auto no-scrollbar shadow-[0_-20px_50px_-20px_rgba(0,0,0,0.3)] border-t border-white"
             >
                <div className="flex justify-between items-center mb-8 shrink-0">
                   <h3 className="text-2xl font-black text-[#1a1a1a] tracking-tighter italic">Votre Panier</h3>
                   <button onClick={() => setIsCartOpen(false)} className="w-10 h-10 bg-black/5 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors">
                     <X size={20} />
                   </button>
                </div>

                {/* Service Type Selection */}
                <div className="grid grid-cols-3 gap-2 mb-8 p-1.5 bg-black/5 rounded-[1.5rem] shrink-0">
                  {['on_site', 'takeaway', 'delivery'].map((s) => (
                    <button 
                      key={s}
                      onClick={() => setServiceType(s as any)}
                      className={cn(
                        "py-3 rounded-xl text-[10px] uppercase font-bold tracking-[0.15em] transition-all",
                        serviceType === s ? "bg-white text-[#0d2a1d] shadow-md shadow-black/5" : "text-gray-400 hover:text-gray-600"
                      )}
                    >
                      {s === 'on_site' ? 'Sur Place' : s === 'takeaway' ? 'Emporter' : 'Livrer'}
                    </button>
                  ))}
                </div>

                <div className="flex-1 space-y-4 mb-8 overflow-y-auto no-scrollbar">
                   {cart.map((c) => (
                     <div key={c.item.id} className="flex justify-between items-center p-4 glass-effect border-white/40 rounded-[1.5rem] shadow-sm">
                        <div className="flex-1 pr-4">
                           <h4 className="font-bold text-[#1a1a1a] text-sm tracking-tight">{c.item.name}</h4>
                           <p className="text-xs font-bold text-[#22c55e]">{formatCurrency(c.item.price)}</p>
                        </div>
                        <div className="flex items-center gap-4 bg-white/40 p-1.5 rounded-2xl border border-white">
                           <button onClick={() => removeFromCart(c.item.id)} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-white hover:text-red-500 transition-all active:scale-90"><Minus size={16} /></button>
                           <span className="text-sm font-black w-4 text-center">{c.quantity}</span>
                           <button onClick={() => addToCart(c.item)} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:bg-white hover:text-[#22c55e] transition-all active:scale-90"><Plus size={16} /></button>
                        </div>
                     </div>
                   ))}
                </div>

                {/* Customer Info Form */}
                <div className="space-y-6 mb-8 shrink-0 bg-white/40 p-6 rounded-[2rem] border border-white">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Nom Complet</label>
                        <input 
                          type="text" 
                          placeholder="Moussa Diop"
                          value={customerInfo.name}
                          onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                          className="w-full p-4 bg-white border border-black/5 rounded-2xl outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 focus:ring-2 focus:ring-[#22c55e] transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Téléphone</label>
                        <input 
                          type="tel" 
                          placeholder="77 000 00 00"
                          value={customerInfo.phone}
                          onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                          className="w-full p-4 bg-white border border-black/5 rounded-2xl outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 focus:ring-2 focus:ring-[#22c55e] transition-all"
                        />
                      </div>
                   </div>

                   {serviceType === 'delivery' ? (
                     <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Adresse de Livraison</label>
                        <textarea 
                          placeholder="Quartier, Immeuble, Appartement..."
                          value={customerInfo.address}
                          onChange={(e) => setCustomerInfo({...customerInfo, address: e.target.value})}
                          className="w-full p-4 bg-white border border-black/5 rounded-2xl outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 focus:ring-2 focus:ring-[#22c55e] transition-all min-h-[80px] resize-none"
                        />
                     </div>
                   ) : serviceType === 'on_site' ? (
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase font-black text-gray-400 tracking-widest px-2">Numéro de Table (Optionnel)</label>
                        <input 
                          type="text" 
                          placeholder="Ex: 5"
                          value={customerInfo.table}
                          onChange={(e) => setCustomerInfo({...customerInfo, table: e.target.value})}
                          className="w-full p-4 bg-white border border-black/5 rounded-2xl outline-none text-xs font-bold uppercase tracking-widest placeholder:text-gray-300 focus:ring-2 focus:ring-[#22c55e] transition-all"
                        />
                      </div>
                   ) : null}
                </div>

                <div className="p-6 bg-[#0d2a1d] rounded-[2rem] space-y-6 shadow-2xl shadow-green-900/40 border border-white/20">
                   <div className="flex justify-between items-end text-white">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60 mb-1">Total Commande</p>
                        <p className="text-3xl font-black tracking-tighter italic">{formatCurrency(cartTotal)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-60 mb-1">Paiement</p>
                        <p className="text-xs font-bold uppercase tracking-widest text-[#22c55e]">Wave Preferred</p>
                      </div>
                   </div>
                   <button 
                     onClick={placeOrder}
                     disabled={cart.length === 0 || !customerInfo.name || !customerInfo.phone}
                     className="w-full bg-[#22c55e] text-[#0d2a1d] p-5 rounded-[1.5rem] font-bold text-base uppercase tracking-widest shadow-lg shadow-green-600/20 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale disabled:scale-100"
                   >
                     Confirmer & Régler
                   </button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
