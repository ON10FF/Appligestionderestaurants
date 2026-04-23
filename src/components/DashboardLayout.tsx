import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Utensils, 
  ClipboardList, 
  Settings, 
  LogOut, 
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { cn } from '../lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { restaurant } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/manager/login');
  };

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/manager' },
    { name: 'Commandes', icon: ClipboardList, path: '/manager/orders' },
    { name: 'Menu Digital', icon: Utensils, path: '/manager/menu' },
    { name: 'Paramètres', icon: Settings, path: '/manager/settings' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Sidebar - Dark Green as per design */}
      <aside className="w-64 h-full bg-[#0d2a1d] text-white flex flex-col sticky top-0 h-screen">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-[#22c55e] rounded-xl flex items-center justify-center font-bold text-xl text-white">
            {restaurant?.name?.charAt(0) || 'R'}
          </div>
          <h1 className="text-xl font-bold tracking-tight">{restaurant?.name || 'RestoPro'}</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg transition-all",
                  isActive 
                    ? "bg-white/10 border border-white/5 opacity-100 shadow-sm shadow-black/20" 
                    : "opacity-60 hover:opacity-100 hover:bg-white/5"
                )}
              >
                <Icon size={20} className={cn(isActive ? "text-[#22c55e]" : "")} />
                <span className="font-medium">{item.name}</span>
                {isActive && <div className="ml-auto w-1 h-4 bg-[#22c55e] rounded-full" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-6 border-t border-white/10">
          <div className="bg-white/5 rounded-xl p-4 text-xs mb-4">
            <p className="opacity-60 mb-1">Mode Restaurant</p>
            <div className="flex items-center gap-2 text-green-400 font-medium">
               <div className={cn("w-2 h-2 rounded-full animate-pulse", restaurant?.isOpen ? "bg-green-400" : "bg-red-400")}></div>
               {restaurant?.isOpen ? "Ouvert (En Ligne)" : "Fermé"}
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-2 text-white/40 hover:text-white transition-colors text-sm font-medium"
          >
            <LogOut size={16} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-full flex flex-col min-h-screen">
        <header className="h-20 px-8 flex items-center justify-between glass-header sticky top-0 z-10">
           <div className="flex flex-col">
             <h2 className="text-lg font-semibold text-[#1a1a1a]">
               {navItems.find(i => i.path === location.pathname)?.name || 'Tableau de Bord'}
             </h2>
             <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">
                {new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
             </p>
           </div>
           <div className="flex items-center gap-6">
              {restaurant?.id && (
                <Link 
                  to={`/m/${restaurant.id}`} 
                  target="_blank"
                  className="bg-white/60 text-[#1a1a1a] px-4 py-2 rounded-full border border-white text-xs font-semibold hover:bg-white transition-all shadow-sm"
                >
                  Ouvrir Menu Client
                </Link>
              )}
              <div className="flex items-center gap-2 bg-white/60 p-1.5 rounded-full border border-white pr-4">
                <div className="w-8 h-8 rounded-full bg-[#f97316] flex items-center justify-center text-white text-xs font-bold uppercase">
                  {restaurant?.name?.charAt(0) || 'R'}
                </div>
                <span className="text-sm font-medium text-[#1a1a1a]">Gérant</span>
              </div>
           </div>
        </header>

        <div className="p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}
