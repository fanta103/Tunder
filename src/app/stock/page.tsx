'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import {
  BarChart3,
  Spool,
  Package,
  ClipboardList,
  MoreHorizontal,
  Zap,
  Lock,
  LogOut,
  Loader2,
} from 'lucide-react';
import { isStockAuthenticated, stockLogin, stockLogout } from '@/lib/stock-utils';

// Lazy-load heavy tab components — only the active tab is loaded
const DashboardTab = dynamic(() => import('@/components/stock/dashboard-tab').then(m => ({ default: m.DashboardTab })), {
  loading: () => <div className="p-4 space-y-3"><div className="h-10 bg-slate-800 rounded-lg animate-pulse" /><div className="h-28 bg-slate-800 rounded-xl animate-pulse" /><div className="h-28 bg-slate-800 rounded-xl animate-pulse" /></div>,
});
const FilamentTab = dynamic(() => import('@/components/stock/filament-tab').then(m => ({ default: m.FilamentTab })), {
  loading: () => <div className="p-4 space-y-3"><div className="h-10 bg-slate-800 rounded-lg animate-pulse" /></div>,
});
const ProduitsTab = dynamic(() => import('@/components/stock/produits-tab').then(m => ({ default: m.ProduitsTab })), {
  loading: () => <div className="p-4 space-y-3"><div className="h-10 bg-slate-800 rounded-lg animate-pulse" /></div>,
});
const CommandesTab = dynamic(() => import('@/components/stock/commandes-tab').then(m => ({ default: m.CommandesTab })), {
  loading: () => <div className="p-4 space-y-3"><div className="h-10 bg-slate-800 rounded-lg animate-pulse" /></div>,
});
const PlusTab = dynamic(() => import('@/components/stock/plus-tab').then(m => ({ default: m.PlusTab })), {
  loading: () => <div className="p-4 space-y-3"><div className="h-10 bg-slate-800 rounded-lg animate-pulse" /></div>,
});

const tabs = [
  { id: 'dashboard', label: 'Tableau', icon: BarChart3 },
  { id: 'filament', label: 'Filament', icon: Spool },
  { id: 'produits', label: 'Produits', icon: Package },
  { id: 'commandes', label: 'Commandes', icon: ClipboardList },
  { id: 'plus', label: 'Plus', icon: MoreHorizontal },
] as const;

type TabId = (typeof tabs)[number]['id'];

export default function StockPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Check existing auth on mount
  useEffect(() => {
    setChecking(false);
    if (isStockAuthenticated()) {
      setAuthenticated(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');

    // Try API login first (works when new code is deployed)
    const success = await stockLogin(password);
    if (success) {
      setAuthenticated(true);
      setPassword('');
      setLoggingIn(false);
      return;
    }

    // Fallback: verify password by testing dashboard API directly
    // If the password matches the server's ADMIN_SECRET, the API will return 200
    try {
      const res = await fetch('/api/stock/dashboard', {
        headers: { Authorization: `Bearer ${password}` },
      });
      if (res.ok) {
        // Password is correct — set cookie directly on client side
        document.cookie = `stock_token=${encodeURIComponent(password)}; path=/; max-age=${60 * 60 * 24 * 7}; secure; samesite=lax`;
        setAuthenticated(true);
        setPassword('');
      } else {
        setLoginError('Mot de passe incorrect');
      }
    } catch {
      setLoginError('Erreur de connexion');
    }
    setLoggingIn(false);
  };

  const handleLogout = async () => {
    await stockLogout();
    // Also clear cookie directly
    document.cookie = 'stock_token=; path=/; max-age=0';
    setAuthenticated(false);
  };

  // Loading state while checking cookie
  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center mb-8">
            <div className="flex items-center justify-center w-16 h-16 bg-amber-500 rounded-2xl mb-4">
              <Zap className="w-9 h-9 text-slate-900" />
            </div>
            <h1 className="text-2xl font-bold text-white">Thunder 3D</h1>
            <p className="text-slate-400 text-sm mt-1">Gestion de Stock</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setLoginError(''); }}
                  placeholder="Entrez le mot de passe"
                  className="w-full pl-10 pr-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                  autoFocus
                />
              </div>
            </div>

            {loginError && (
              <p className="text-red-400 text-sm text-center">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !password}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-500 text-slate-900 font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {loggingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connexion...
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          <p className="text-slate-600 text-xs text-center mt-6">
            Acces reserve au proprietaire
          </p>
        </div>
      </div>
    );
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab />;
      case 'filament':
        return <FilamentTab />;
      case 'produits':
        return <ProduitsTab />;
      case 'commandes':
        return <CommandesTab />;
      case 'plus':
        return <PlusTab />;
      default:
        return <DashboardTab />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 px-4 py-3 safe-area-top">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 bg-amber-500 rounded-lg">
              <Zap className="w-5 h-5 text-slate-900" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Thunder 3D</h1>
              <p className="text-xs text-slate-400 leading-tight">Gestion de Stock</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
            title="Deconnexion"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        {renderTab()}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-sm border-t border-slate-800 safe-area-bottom">
        <div className="flex items-center justify-around px-1">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-2 px-2 min-w-[60px] min-h-[52px] transition-all duration-200 rounded-lg mt-1 ${
                  isActive
                    ? 'text-amber-400 bg-amber-400/10'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.5]'}`} />
                <span className={`text-[10px] mt-0.5 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
