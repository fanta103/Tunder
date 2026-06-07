'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BarChart3,
  Spool,
  Package,
  ClipboardList,
  MoreHorizontal,
  Zap,
} from 'lucide-react';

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
  { id: 'dashboard', label: 'Tableau', icon: BarChart3, emoji: '📊' },
  { id: 'filament', label: 'Filament', icon: Spool, emoji: '🧵' },
  { id: 'produits', label: 'Produits', icon: Package, emoji: '📦' },
  { id: 'commandes', label: 'Commandes', icon: ClipboardList, emoji: '📋' },
  { id: 'plus', label: 'Plus', icon: MoreHorizontal, emoji: '⚙️' },
] as const;

type TabId = (typeof tabs)[number]['id'];

export default function StockPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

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
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 bg-amber-500 rounded-lg">
            <Zap className="w-5 h-5 text-slate-900" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">Thunder 3D</h1>
            <p className="text-xs text-slate-400 leading-tight">Gestion de Stock</p>
          </div>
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
