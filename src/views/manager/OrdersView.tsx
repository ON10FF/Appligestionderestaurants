import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { 
  ClipboardList, 
  Search, 
  ChevronDown,
  Printer,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShoppingBag,
  Clock,
  ArrowRight,
  MapPin
} from 'lucide-react';
import { collection, onSnapshot, query, updateDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Order, OrderStatus } from '../../types';
import { formatCurrency, cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function OrdersView() {
  const { restaurant } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!restaurant) return;

    const ordersRef = collection(db, 'restaurants', restaurant.id, 'orders');
    const q = query(ordersRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() } as Order)));
    });

    return unsubscribe;
  }, [restaurant]);

  const updateStatus = async (orderId: string, status: OrderStatus) => {
    if (!restaurant) return;
    await updateDoc(doc(db, 'restaurants', restaurant.id, 'orders', orderId), {
      status,
      updatedAt: new Date().toISOString()
    });
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, status } : null);
    }
  };

  const filteredOrders = orders.filter(o => filter === 'all' || o.status === filter);

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'pending': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'payment_signaled': return 'bg-yellow-50 text-yellow-600 border-yellow-100';
      case 'paid': return 'bg-green-50 text-green-600 border-green-100';
      case 'preparing': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'ready': return 'bg-purple-50 text-purple-600 border-purple-100';
      case 'delivered': return 'bg-gray-50 text-gray-400 border-gray-100';
      case 'cancelled': return 'bg-red-50 text-red-600 border-red-100';
      default: return 'bg-gray-50 text-gray-500';
    }
  };

  const getStatusLabel = (status: OrderStatus) => {
    switch (status) {
      case 'pending': return 'En attente';
      case 'payment_signaled': return 'Paiement signalé';
      case 'paid': return 'Payée';
      case 'preparing': return 'En cuisine';
      case 'ready': return 'Prête';
      case 'delivered': return 'Livrée';
      case 'cancelled': return 'Annulée';
      default: return status;
    }
  };

  return (
    <DashboardLayout>
      <div className="flex gap-8 h-[calc(100vh-160px)]">
        {/* List Side */}
        <div className="flex-1 flex flex-col min-w-0">
           <div className="flex justify-between items-end mb-6 shrink-0">
              <div className="flex gap-2">
                {['all', 'pending', 'payment_signaled', 'paid', 'preparing', 'ready'].map((f) => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f as any)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-tight transition-all border",
                      filter === f 
                        ? "bg-[#5A5A40] text-white border-[#5A5A40]" 
                        : "bg-white text-gray-400 border-gray-100 hover:border-gray-200"
                    )}
                  >
                    {f === 'all' ? 'Toutes' : getStatusLabel(f as any)}
                  </button>
                ))}
              </div>
           </div>

           <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
             {filteredOrders.length === 0 && (
               <div className="h-full flex flex-col items-center justify-center text-gray-400 opacity-50">
                  <ClipboardList size={48} className="mb-4" />
                  <p className="font-medium">Aucune commande trouvée</p>
               </div>
             )}
             {filteredOrders.map((order) => (
               <motion.div 
                 layout
                 key={order.id}
                 onClick={() => setSelectedOrder(order)}
                 className={cn(
                   "glass-effect p-5 rounded-2xl cursor-pointer transition-all hover:shadow-md active:scale-[0.98]",
                   selectedOrder?.id === order.id ? "bg-white shadow-xl scale-[1.02] border-[#22c55e]" : "shadow-sm"
                 )}
               >
                 <div className="flex justify-between items-start mb-3">
                   <div className="flex items-center gap-2">
                     <span className="text-[10px] font-bold text-gray-300 font-mono tracking-tighter">#{order.id.slice(-6).toUpperCase()}</span>
                     <div className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border", getStatusColor(order.status))}>
                        {getStatusLabel(order.status)}
                     </div>
                   </div>
                   <span className="text-xs font-medium text-gray-400">
                     {order.createdAt ? format(new Date(order.createdAt), 'HH:mm', { locale: fr }) : '--:--'}
                   </span>
                 </div>

                 <div className="flex justify-between items-end">
                   <div>
                     <h4 className="font-semibold text-base">{order.customerName || 'Aminata Sarr'}</h4>
                     <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-0.5 font-bold uppercase tracking-wider">
                       {order.serviceType === 'on_site' ? <ShoppingBag size={10}/> : <Truck size={10}/>}
                       <span className="capitalize">{order.serviceType.replace('_', ' ')}</span>
                       {order.tableNumber && <span className="text-[#22c55e] tracking-tight">• Table {order.tableNumber}</span>}
                     </div>
                   </div>
                   <div className="text-right">
                     <div className="font-bold text-[#22c55e] text-lg leading-none">{formatCurrency(order.total)}</div>
                   </div>
                 </div>
               </motion.div>
             ))}
           </div>
        </div>

        {/* Detail Side */}
        <div className="w-[400px] glass-effect rounded-3xl flex flex-col overflow-hidden shrink-0 shadow-2xl relative">
           <AnimatePresence mode="wait">
             {selectedOrder ? (
               <motion.div 
                 key={selectedOrder.id}
                 initial={{ opacity: 0, x: 20 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, x: 20 }}
                 className="flex flex-col h-full"
               >
                 {/* Detail Header */}
                 <div className="p-8 border-b border-black/5 shrink-0 bg-white/40">
                    <div className="flex justify-between items-start mb-6">
                       <div>
                         <h2 className="text-2xl font-bold tracking-tight">Commande #{selectedOrder.id.slice(-6).toUpperCase()}</h2>
                         <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mt-1">Placée à {format(new Date(selectedOrder.createdAt), 'HH:mm, d MMMM', { locale: fr })}</p>
                       </div>
                       <button className="p-3 bg-white/60 rounded-xl hover:bg-white transition-colors shadow-sm">
                         <Printer size={20} className="text-[#22c55e]" />
                       </button>
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-white/60 rounded-xl border border-white/50">
                       <div className="w-10 h-10 bg-[#22c55e] text-white rounded-xl flex items-center justify-center">
                          <CheckCircle2 size={20} />
                       </div>
                       <div className="flex-1">
                          <p className="text-[10px] uppercase font-bold text-gray-400 leading-none mb-1 tracking-widest">Statut</p>
                          <p className="text-sm font-bold text-[#1a1a1a]">{getStatusLabel(selectedOrder.status)}</p>
                       </div>
                    </div>
                 </div>

                 {/* Detail Body */}
                 <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                    <section>
                      <h3 className="text-[10px] uppercase font-bold text-gray-500 mb-4 tracking-widest">Détails Cuisine</h3>
                      <div className="space-y-4">
                        {selectedOrder.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <div className="flex items-start gap-3">
                               <span className="w-6 h-6 bg-black/5 rounded-md flex items-center justify-center text-[10px] font-bold text-[#22c55e] shrink-0">{item.quantity}×</span>
                               <span className="font-semibold text-[#1a1a1a]">{item.name}</span>
                            </div>
                            <span className="text-gray-400 font-medium">{formatCurrency(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="bg-white/40 p-6 rounded-2xl border border-white/50 space-y-3">
                       <div className="flex justify-between text-xs font-bold text-gray-500 uppercase">
                         <span>Total Articles</span>
                         <span>{formatCurrency(selectedOrder.total)}</span>
                       </div>
                       <div className="h-px bg-black/5" />
                       <div className="flex justify-between text-xl font-bold">
                         <span className="tracking-tight text-[#1a1a1a]">Total</span>
                         <span className="text-[#22c55e] shadow-sm">{formatCurrency(selectedOrder.total)}</span>
                       </div>
                    </section>
                    
                    <section>
                       <h3 className="text-[10px] uppercase font-bold text-gray-500 mb-4 tracking-widest">Client</h3>
                       <div className="space-y-4 text-sm">
                          <div className="flex items-center gap-3">
                             <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#f97316] shadow-sm"><ShoppingBag size={18} /></div>
                             <div>
                               <p className="font-bold text-[#1a1a1a] mb-1">{selectedOrder.customerName || 'Fatou Diop'}</p>
                               <p className="text-xs text-gray-400 font-medium">{selectedOrder.customerPhone || 'Pas de numéro'}</p>
                             </div>
                          </div>
                          {selectedOrder.deliveryAddress && (
                            <div className="flex items-start gap-3 p-4 bg-white/40 rounded-xl border border-white/50 text-xs">
                               <MapPin size={16} className="text-[#22c55e] shrink-0" />
                               <p className="font-medium text-gray-600 leading-relaxed">{selectedOrder.deliveryAddress}</p>
                            </div>
                          )}
                       </div>
                    </section>
                 </div>

                 {/* Detail Actions */}
                 <div className="p-8 border-t border-black/5 shrink-0 bg-white/40 backdrop-blur-md">
                    <div className="grid grid-cols-2 gap-4">
                      {selectedOrder.status === 'payment_signaled' && (
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'paid')}
                          className="col-span-2 bg-[#22c55e] text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-green-600/20 hover:opacity-90 transition-opacity"
                        >
                          Valider le Paiement
                        </button>
                      )}
                      
                      {selectedOrder.status === 'paid' && (
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'preparing')}
                          className="col-span-2 bg-[#22c55e] text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-green-600/20"
                        >
                          Envoyer en Cuisine
                        </button>
                      )}

                      {selectedOrder.status === 'preparing' && (
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'ready')}
                          className="col-span-2 bg-blue-600 text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
                        >
                          Commande Prête
                        </button>
                      )}

                      {selectedOrder.status === 'ready' && (
                        <button 
                          onClick={() => updateStatus(selectedOrder.id, 'delivered')}
                          className="col-span-2 bg-black text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-black/20"
                        >
                          Marquer Livrée
                        </button>
                      )}

                      <button 
                        onClick={() => updateStatus(selectedOrder.id, 'cancelled')}
                        className="p-4 rounded-xl font-bold text-red-500 bg-red-50 hover:bg-red-100 transition-colors text-xs uppercase"
                      >
                        Annuler
                      </button>
                      <button className="p-4 rounded-xl font-bold text-[#1a1a1a] bg-white border border-black/5 hover:bg-gray-50 transition-colors text-xs uppercase shadow-sm">
                        Imprimer
                      </button>
                    </div>
                 </div>
               </motion.div>
             ) : (
               <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-12 text-center">
                  <div className="w-20 h-20 bg-[#f5f5f0] rounded-full flex items-center justify-center mb-6">
                    <ArrowRight size={32} />
                  </div>
                  <h3 className="text-xl font-serif mb-2">Sélectionnez une commande</h3>
                  <p className="text-sm">Cliquez sur une commande à gauche pour voir les détails et agir.</p>
               </div>
             )}
           </AnimatePresence>
        </div>
      </div>
    </DashboardLayout>
  );
}
