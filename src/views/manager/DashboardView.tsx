import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { 
  TrendingUp, 
  Users, 
  ShoppingBag, 
  ArrowUpRight, 
  ArrowDownRight,
  ClipboardCheck,
  Clock
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Order } from '../../types';
import { formatCurrency } from '../../lib/utils';
import { motion } from 'motion/react';

export default function DashboardView() {
  const { restaurant } = useAuth();
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    activeOrders: 0
  });
  const [lastOrders, setLastOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!restaurant) return;

    const fetchStats = async () => {
      setLoading(true);
      try {
        const ordersRef = collection(db, 'restaurants', restaurant.id, 'orders');
        
        // Stats calculations would usually be done via aggregation or a server function
        // For MVP we fetch and calculate
        const q = query(ordersRef, orderBy('createdAt', 'desc'), limit(50));
        const snapshot = await getDocs(q);
        
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        
        const paidRevenue = ordersData
          .filter(o => o.status === 'paid' || o.status === 'delivered')
          .reduce((sum, o) => sum + o.total, 0);

        setStats({
          totalRevenue: paidRevenue,
          totalOrders: ordersData.length,
          pendingOrders: ordersData.filter(o => o.status === 'pending' || o.status === 'payment_signaled').length,
          activeOrders: ordersData.filter(o => ['paid', 'preparing', 'ready'].includes(o.status)).length
        });

        setLastOrders(ordersData.slice(0, 5));
      } catch (error) {
        console.error("Error loading dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [restaurant]);

  // Mock chart data
  const chartData = [
    { name: 'Lun', sales: 45000 },
    { name: 'Mar', sales: 52000 },
    { name: 'Mer', sales: 48000 },
    { name: 'Jeu', sales: 61000 },
    { name: 'Ven', sales: 75000 },
    { name: 'Sam', sales: 88000 },
    { name: 'Dim', sales: 92000 },
  ];

  const StatCard = ({ title, value, icon: Icon, trend, color, textColor }: any) => (
    <div className="glass-effect p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={cn("p-3 rounded-xl", color, textColor)}>
          <Icon size={24} />
        </div>
        <div className={cn("flex items-center gap-1 text-xs font-bold", trend > 0 ? "text-green-600" : "text-red-600")}>
          {trend > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(trend)}%
        </div>
      </div>
      <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">{title}</h3>
      <p className="text-2xl font-bold text-[#1a1a1a]">{value}</p>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            title="CA Journalier" 
            value={formatCurrency(stats.totalRevenue)} 
            icon={TrendingUp} 
            trend={12} 
            color="bg-green-100"
            textColor="text-green-600"
          />
          <StatCard 
            title="Commandes" 
            value={stats.totalOrders} 
            icon={ShoppingBag} 
            trend={8} 
            color="bg-orange-100"
            textColor="text-orange-600"
          />
          <StatCard 
            title="En Attente" 
            value={stats.pendingOrders} 
            icon={Clock} 
            trend={-5} 
            color="bg-yellow-100"
            textColor="text-yellow-600"
          />
          <div className="glass-effect p-6 rounded-2xl border border-[#25d366]/20 bg-[#25d366]/5">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 rounded-xl bg-[#25d366]/20 text-[#075e54]">
                <Users size={24} />
              </div>
              <div className="text-[10px] bg-[#25d366] text-white px-2 py-0.5 rounded-full font-bold">LIVE</div>
            </div>
            <h3 className="text-[#075e54] text-xs font-bold uppercase tracking-wider mb-1">WhatsApp Sync</h3>
            <p className="text-2xl font-bold text-[#075e54]">Actif</p>
          </div>
        </div>

        {/* Charts & Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="glass-effect p-8 rounded-3xl">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-lg font-bold">Performance Hebdomadaire</h3>
                  <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mt-1">Ventes nettes en FCFA</p>
                </div>
                <select className="bg-white/40 border border-white/20 rounded-xl text-xs font-bold p-2 outline-none">
                  <option>7 derniers jours</option>
                  <option>30 derniers jours</option>
                </select>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af', fontWeight: 600}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af', fontWeight: 600}} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(10px)' }}
                    />
                    <Area type="monotone" dataKey="sales" stroke="#22c55e" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-effect rounded-3xl overflow-hidden shadow-sm">
               <div className="p-6 border-b border-black/5 flex justify-between items-center">
                 <h3 className="font-bold text-lg">Dernières Commandes</h3>
                 <div className="flex gap-2">
                    <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-600 border border-orange-200 text-[10px] font-bold">Signalé</span>
                    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-600 border border-blue-200 text-[10px] font-bold">Payé</span>
                 </div>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead className="bg-black/5 text-[10px] uppercase font-bold text-gray-500">
                     <tr className="border-b border-black/5">
                       <th className="px-6 py-4">Commande</th>
                       <th className="px-6 py-4">Client</th>
                       <th className="px-6 py-4">Total</th>
                       <th className="px-6 py-4 text-right">Actions</th>
                     </tr>
                   </thead>
                   <tbody className="text-sm">
                     {lastOrders.map((order) => (
                       <tr key={order.id} className="border-b border-black/5 hover:bg-white/40 transition-colors">
                         <td className="px-6 py-4 font-mono text-xs font-bold text-[#22c55e]">#{order.id.slice(0, 6).toUpperCase()}</td>
                         <td className="px-6 py-4">
                            <div className="font-semibold">{order.customerName || 'Aminata Sarr'}</div>
                            <div className="text-[10px] text-gray-400 capitalize">{order.serviceType}</div>
                         </td>
                         <td className="px-6 py-4 font-bold">{formatCurrency(order.total)}</td>
                         <td className="px-6 py-4 text-right">
                           <button className="bg-[#22c55e] text-white px-3 py-1 rounded-lg text-xs font-bold shadow-lg shadow-green-600/20">Détails</button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>

          <div className="space-y-8">
             <div className="bg-[#0d2a1d] text-white p-8 rounded-3xl relative overflow-hidden">
                <div className="absolute -right-4 -top-4 w-24 h-24 bg-[#22c55e] rounded-full blur-3xl opacity-20"></div>
                <h3 className="text-xl font-bold mb-4 tracking-tight">Teranga Pro</h3>
                <p className="text-white/60 text-sm mb-6 leading-relaxed">
                  Exportez vos données de ventes du mois pour votre comptable en un clic.
                </p>
                <button className="w-full bg-[#22c55e] p-4 rounded-xl font-bold tracking-wide flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                   Exporter (CVS/PDF)
                   <ArrowUpRight size={18} />
                </button>
             </div>

             <div className="glass-effect p-6 rounded-3xl">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-6 font-bold">Top Plats Vendus</h3>
                <div className="space-y-4">
                  {[
                    { name: 'Thieboudienne', sold: 42, color: 'bg-green-500' },
                    { name: 'Yassa Poulet', sold: 38, color: 'bg-orange-500' },
                    { name: 'Mafé Boeuf', sold: 25, color: 'bg-blue-500' },
                  ].map((item, idx) => (
                    <div key={idx} className="space-y-2">
                       <div className="flex justify-between text-xs font-bold uppercase tracking-tighter">
                         <span className="text-gray-600">{item.name}</span>
                         <span className="text-[#22c55e]">{item.sold} ventes</span>
                       </div>
                       <div className="h-2 w-full bg-black/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(item.sold / 50) * 100}%` }}
                            className={cn("h-full rounded-full", item.color)}
                          />
                       </div>
                    </div>
                  ))}
                </div>
             </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function cn(...inputs: any) {
  return inputs.filter(Boolean).join(' ');
}
