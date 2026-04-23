import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Suspense, lazy } from 'react';

// Lazy load views
const MenuView = lazy(() => import('./views/client/MenuView'));
const OrderConfirmation = lazy(() => import('./views/client/OrderConfirmation'));
const LoginView = lazy(() => import('./views/auth/LoginView'));
const DashboardView = lazy(() => import('./views/manager/DashboardView'));
const MenuManager = lazy(() => import('./views/manager/MenuManager'));
const OrdersView = lazy(() => import('./views/manager/OrdersView'));
const SettingsView = lazy(() => import('./views/manager/SettingsView'));

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center">Chargement...</div>;
  return user ? <>{children}</> : <Navigate to="/manager/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Suspense fallback={<div className="h-screen flex items-center justify-center">Chargement...</div>}>
          <Routes>
            {/* Client Routes - accessible via restaurant ID in URL or subdomain */}
            <Route path="/m/:restaurantId" element={<MenuView />} />
            <Route path="/order/:orderId" element={<OrderConfirmation />} />

            {/* Admin/Manager Routes */}
            <Route path="/manager/login" element={<LoginView />} />
            <Route 
              path="/manager" 
              element={
                <PrivateRoute>
                  <DashboardView />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/manager/menu" 
              element={
                <PrivateRoute>
                  <MenuManager />
                </PrivateRoute>
              } 
            />
             <Route 
              path="/manager/orders" 
              element={
                <PrivateRoute>
                  <OrdersView />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/manager/settings" 
              element={
                <PrivateRoute>
                  <SettingsView />
                </PrivateRoute>
              } 
            />

            {/* Default redirect or landing */}
            <Route path="/" element={<Navigate to="/manager/login" />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}
