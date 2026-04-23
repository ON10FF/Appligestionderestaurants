import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  ChevronLeft, 
  MessageCircle, 
  Smartphone, 
  QrCode, 
  Copy, 
  Clock,
  ArrowRight
} from 'lucide-react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Order, Restaurant } from '../../types';
import { formatCurrency, cn } from '../../lib/utils';
import { motion } from 'motion/react';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const restaurantId = searchParams.get('restaurant');
  const navigate = useNavigate();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'wave' | 'om'>('wave');
  const [reference, setReference] = useState('');
  const [notified, setNotified] = useState(false);

  useEffect(() => {
    if (!orderId || !restaurantId) return;

    const unsubOrder = onSnapshot(doc(db, 'restaurants', restaurantId, 'orders', orderId), (snap) => {
      setOrder({ id: snap.id, ...snap.data() } as Order);
    });

    const unsubResto = onSnapshot(doc(db, 'restaurants', restaurantId), (snap) => {
      setRestaurant({ id: snap.id, ...snap.data() } as Restaurant);
    });

    return () => { unsubOrder(); unsubResto(); };
  }, [orderId, restaurantId]);

  const confirmPaymentSignal = async () => {
    if (!orderId || !restaurantId) return;
    await updateDoc(doc(db, 'restaurants', restaurantId, 'orders', orderId), {
      status: 'payment_signaled',
      paymentMethod,
      paymentReference: reference,
      updatedAt: new Date().toISOString()
    });
    setNotified(true);
  };

  const openWhatsApp = () => {
    if (!restaurant || !order) return;
    const msg = `Bonjour, j'ai réglé la commande #CMD-${order.id.slice(-6).toUpperCase()} d'un montant de ${formatCurrency(order.total)}. (Méthode: ${paymentMethod.toUpperCase()})`;
    const url = `https://wa.me/${restaurant.phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    confirmPaymentSignal();
  };

  if (!order || !restaurant) return <div className="h-screen flex items-center justify-center bg-brand-bg font-bold uppercase tracking-widest text-[#22c55e]">Chargement...</div>;

  const isTerminalStatus = ['paid', 'preparing', 'ready', 'delivered'].includes(order.status);

  return (
    <div className="min-h-screen pb-12">
       <header className="glass-header p-4 sticky top-0 z-40">
          <div className="max-w-md mx-auto flex items-center justify-between">
             <button 
               onClick={() => navigate(`/m/${restaurantId}`)}
               className="flex items-center gap-2 text-gray-400 font-bold text-xs uppercase tracking-widest hover:text-[#22c55e] transition-colors"
             >
               <ChevronLeft size={16} />
               Menu
             </button>
             <h1 className="font-bold text-[#1a1a1a] tracking-tight">Commande #{order.id.slice(-6).toUpperCase()}</h1>
          </div>
       </header>

       <main className="max-w-md mx-auto p-4 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-[3rem] shadow-xl overflow-hidden"
          >
             <div className="p-8 text-center border-b border-black/5 bg-white/40">
                <div className="w-20 h-20 bg-[#0d2a1d] text-[#22c55e] rounded-[2rem] flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-900/10">
                  {isTerminalStatus ? <CheckCircle2 size={32} /> : <Clock size={32} />}
                </div>
                <h2 className="text-2xl font-bold tracking-tight mb-1 text-[#1a1a1a]">
                  {isTerminalStatus ? 'Plat en Route !' : 'Commande Reçue'}
                </h2>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em]">
                   Statut: {order.status}
                </p>
             </div>

          <div className="p-8 space-y-8">
             {/* Order Progress Indicator */}
             <div className="flex justify-between relative px-2">
                <div className="absolute top-1.5 left-4 right-4 h-0.5 bg-black/5 z-0" />
                {[
                  { label: 'Reçue', active: true },
                  { label: 'Payée', active: ['paid', 'preparing', 'ready', 'delivered'].includes(order.status) },
                  { label: 'Cuisine', active: ['preparing', 'ready', 'delivered'].includes(order.status) },
                  { label: 'Prête', active: order.status === 'delivered' }
                ].map((step, idx) => (
                  <div key={idx} className="relative z-10 flex flex-col items-center gap-2">
                    <div className={cn(
                      "w-4 h-4 rounded-full border-2 transition-all duration-500",
                      step.active ? "bg-[#22c55e] border-[#22c55e] scale-125" : "bg-white border-gray-100"
                    )} />
                    <span className={cn("text-[8px] uppercase font-bold tracking-tighter", step.active ? "text-[#1a1a1a]" : "text-gray-300")}>
                      {step.label}
                    </span>
                  </div>
                ))}
             </div>

             {order.status === 'pending' || order.status === 'payment_signaled' ? (
               <>
                 <section className="space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-gray-400 text-center">Total à régler</h3>
                    <div className="bg-[#0d2a1d] p-6 rounded-[2rem] text-center shadow-lg shadow-green-900/10">
                       <p className="text-3xl font-bold text-white leading-none">{formatCurrency(order.total)}</p>
                    </div>
                 </section>

                 <section className="space-y-6">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-[#22c55e]/10 text-[#22c55e] rounded-xl flex items-center justify-center">
                          <Smartphone size={20} />
                       </div>
                       <div>
                         <h3 className="font-bold text-[#1a1a1a] tracking-tight leading-none">Paiement Mobile Money</h3>
                         <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mt-1">Dakar, Sénégal</p>
                       </div>
                    </div>

                    <div className="flex gap-3">
                       <button 
                         onClick={() => setPaymentMethod('wave')}
                         className={cn(
                           "flex-1 p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                           paymentMethod === 'wave' ? "border-[#22c55e] bg-[#22c55e]/10 shadow-sm" : "border-black/5 text-gray-400 bg-white/40"
                         )}
                       >
                         <span className={cn("text-[10px] font-black italic", paymentMethod === 'wave' ? "text-blue-500" : "")}>WAVE</span>
                         <span className="text-[8px] font-bold uppercase tracking-widest leading-none">Business</span>
                       </button>
                       <button 
                         onClick={() => setPaymentMethod('om')}
                         className={cn(
                           "flex-1 p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                           paymentMethod === 'om' ? "border-[#22c55e] bg-[#22c55e]/10 shadow-sm" : "border-black/5 text-gray-400 bg-white/40"
                         )}
                       >
                         <span className={cn("text-[10px] font-black italic", paymentMethod === 'om' ? "text-orange-500" : "")}>ORANGE</span>
                         <span className="text-[8px] font-bold uppercase tracking-widest leading-none">Money</span>
                       </button>
                    </div>

                    <div className="bg-white/40 border border-white/60 p-6 rounded-[2.5rem] space-y-6 shadow-sm">
                       <div className="flex justify-between items-center text-xs">
                          <span className="text-gray-400 font-bold uppercase tracking-widest">Numéro Marchand</span>
                          <div className="flex items-center gap-2">
                             <span className="font-bold text-[#1a1a1a] font-mono">{paymentMethod === 'wave' ? restaurant.waveNumber : restaurant.orangeMoneyNumber}</span>
                             <button className="p-2 hover:bg-white rounded-lg transition-colors text-gray-400"><Copy size={16} /></button>
                          </div>
                       </div>
                       
                       {(paymentMethod === 'wave' ? restaurant.waveQrUrl : restaurant.orangeQrUrl) ? (
                         <div className="aspect-square bg-white rounded-3xl flex flex-col items-center justify-center p-8 border border-black/5">
                            <img 
                              src={paymentMethod === 'wave' ? restaurant.waveQrUrl : restaurant.orangeQrUrl} 
                              alt="QR Code" 
                              className="w-full h-full object-contain"
                            />
                            <p className="text-[8px] text-gray-400 mt-4 uppercase font-bold tracking-widest">Scannez pour un règlement éclair</p>
                         </div>
                       ) : (
                         <div className="aspect-square bg-black/5 rounded-3xl flex flex-col items-center justify-center p-8 text-gray-400 border border-dashed border-gray-200">
                           <QrCode size={48} strokeWidth={1} className="mb-2 opacity-50" />
                           <p className="text-center text-[8px] font-bold uppercase tracking-widest">QR Code en attente</p>
                         </div>
                       )}

                       <div className="bg-white/60 p-4 rounded-xl border border-white/80">
                          <p className="text-[10px] text-gray-500 leading-relaxed font-medium italic">
                             Note : Effectuez le transfert et incluez <strong className="text-[#22c55e]">#{order.id.slice(-6).toUpperCase()}</strong> en commentaire.
                          </p>
                       </div>
                    </div>
                 </section>

                 <div className="space-y-4">
                    <button 
                      onClick={openWhatsApp}
                      className="w-full bg-[#25D366] text-white p-5 rounded-[2rem] font-bold text-base shadow-2xl shadow-green-600/30 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                       <MessageCircle size={24} />
                       SIGNALER VIA WHATSAPP
                    </button>
                    {!notified ? (
                       <div className="p-1.5 glass-effect rounded-[2rem] flex items-center overflow-hidden">
                         <input 
                           type="text" 
                           placeholder="Référence transaction..."
                           value={reference}
                           onChange={(e) => setReference(e.target.value)}
                           className="flex-1 bg-transparent p-4 rounded-xl outline-none text-xs font-bold uppercase tracking-widest text-[#1a1a1a]"
                         />
                         <button 
                           onClick={confirmPaymentSignal}
                           className="bg-[#0d2a1d] text-[#22c55e] w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                         >
                           <ArrowRight size={20} />
                         </button>
                       </div>
                    ) : (
                      <div className="p-4 bg-[#22c55e]/10 text-[#22c55e] rounded-[2rem] text-center text-[10px] font-bold uppercase tracking-[0.2em] border border-[#22c55e]/20">
                        Paiement Signalé • Vérification en cours
                      </div>
                    )}
                 </div>
               </>
             ) : (
                <section className="text-center py-8 space-y-8">
                   <div className="p-8 bg-green-50/60 rounded-[2.5rem] border border-green-100/50 shadow-sm">
                      <p className="text-sm font-bold text-green-800 leading-relaxed italic uppercase tracking-tighter">
                        {order.status === 'paid' && 'Paiement validé par le gérant !'}
                        {order.status === 'preparing' && 'Votre plat est en cours de préparation...'}
                        {order.status === 'ready' && 'C’est prêt ! Votre commande vous attend.'}
                        {order.status === 'delivered' && 'Bonne dégustation !'}
                      </p>
                   </div>
                   <div className="space-y-4 bg-white/40 p-6 rounded-3xl border border-white">
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest font-mono">Récapitulatif Articles</p>
                      <div className="space-y-2">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between items-center text-xs">
                             <span className="font-bold text-[#1a1a1a]">{it.quantity}× {it.name}</span>
                             <span className="text-gray-400">{formatCurrency(it.price * it.quantity)}</span>
                          </div>
                        ))}
                      </div>
                   </div>
                   <button 
                     onClick={() => navigate(`/m/${restaurantId}`)}
                     className="w-full bg-[#0d2a1d] p-5 rounded-[2rem] font-bold text-white shadow-xl shadow-green-900/20 active:scale-95 transition-all text-xs uppercase tracking-widest"
                   >
                     Nouveau Délice
                   </button>
                </section>
             )}
          </div>
       </motion.div>

       <div className="text-center space-y-4">
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Un problème ?</p>
          <a 
            href={`tel:${restaurant.phone}`} 
            className="inline-flex items-center gap-3 text-xs font-bold text-[#1a1a1a] bg-white/80 px-8 py-4 rounded-full border border-white shadow-sm hover:bg-white transition-colors"
          >
             <Smartphone size={16} className="text-[#22c55e]" /> 
             Appeler le Restaurant
          </a>
       </div>
    </main>
    </div>
  );
}
