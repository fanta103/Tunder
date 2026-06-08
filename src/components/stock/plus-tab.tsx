'use client';

import { useState } from 'react';
import { ArrowLeft, Printer, Wrench, Store, Wallet, Factory } from 'lucide-react';
import { MachineView } from './machine-view';
import { MaintenanceView } from './maintenance-view';
import { SupplierView } from './supplier-view';
import { FinanceView } from './finance-view';
import { ProductionView } from './production-view';

type ViewId = 'menu' | 'machines' | 'maintenances' | 'suppliers' | 'finances' | 'production';

const MENU_ITEMS = [
  {
    id: 'machines' as ViewId,
    label: 'Machines',
    description: 'Imprimantes & équipements',
    icon: Printer,
    color: 'bg-cyan-500/20 text-cyan-400',
  },
  {
    id: 'maintenances' as ViewId,
    label: 'Maintenances',
    description: 'Entretien & réparations',
    icon: Wrench,
    color: 'bg-orange-500/20 text-orange-400',
  },
  {
    id: 'suppliers' as ViewId,
    label: 'Fournisseurs',
    description: 'Contacts fournisseurs',
    icon: Store,
    color: 'bg-teal-500/20 text-teal-400',
  },
  {
    id: 'finances' as ViewId,
    label: 'Finances',
    description: 'Revenus & dépenses',
    icon: Wallet,
    color: 'bg-emerald-500/20 text-emerald-400',
  },
  {
    id: 'production' as ViewId,
    label: 'Production',
    description: 'File d\'attente & priorités',
    icon: Factory,
    color: 'bg-purple-500/20 text-purple-400',
  },
];

const VIEW_TITLES: Record<string, string> = {
  machines: 'Machines',
  maintenances: 'Maintenances',
  suppliers: 'Fournisseurs',
  finances: 'Finances',
  production: 'Production',
};

export function PlusTab() {
  const [currentView, setCurrentView] = useState<ViewId>('menu');

  if (currentView !== 'menu') {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('menu')}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400" />
          </button>
          <h2 className="text-xl font-bold">{VIEW_TITLES[currentView]}</h2>
        </div>
        {currentView === 'machines' && <MachineView />}
        {currentView === 'maintenances' && <MaintenanceView />}
        {currentView === 'suppliers' && <SupplierView />}
        {currentView === 'finances' && <FinanceView />}
        {currentView === 'production' && <ProductionView />}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-bold">Plus</h2>

      <div className="grid grid-cols-2 gap-3">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className="flex flex-col items-center gap-2.5 p-5 rounded-xl bg-slate-800/80 border border-slate-700 hover:bg-slate-750 hover:border-slate-600 transition-all duration-200 active:scale-95"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.description}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
