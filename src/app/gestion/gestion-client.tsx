'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  BarChart3, Package, Coins, ShoppingCart, DollarSign,
  Plus, Pencil, Trash2, RefreshCw, ChevronDown, ChevronUp,
  X, AlertTriangle, TrendingUp, TrendingDown, Printer,
  Box, Cog, Zap, Gift, Truck, MoreHorizontal,
  PackageCheck, CircleDot, Minus, Search
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// ============================
// TYPES
// ============================

interface FilamentSpool {
  id: number;
  type: string;
  color: string;
  colorHex: string;
  totalWeightG: number;
  remainingWeightG: number;
  costDinars: number;
  supplier: string;
  purchaseDate: string;
  createdAt: string;
  updatedAt: string;
}

interface GadgetItem {
  id: number;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  costPerUnit: number;
  supplier: string;
  createdAt: string;
  updatedAt: string;
}

interface GadgetCostEntry {
  name: string;
  quantity: number;
  costPerUnit: number;
}

interface ProductCost {
  id: number;
  productName: string;
  filamentType: string;
  filamentGrams: number;
  printTimeMin: number;
  packagingCost: number;
  gadgetCostsJson: string;
  electricityCost: number;
  totalCost: number;
  sellingPrice: number;
  profitMargin: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface Machine {
  id: number;
  name: string;
  totalCostDinars: number;
  paidAmountDinars: number;
  purchaseDate: string;
  estimatedLifeHours: number;
  totalUsageHours: number;
  hourlyDepreciation: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  paidPercentage?: number;
}

interface Expense {
  id: number;
  description: string;
  amount: number;
  category: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

interface RevenueEntry {
  id: number;
  source: string;
  orderId: number | null;
  description: string;
  amount: number;
  date: string;
  createdAt: string;
  updatedAt: string;
}

interface Order {
  id: number;
  customerName: string;
  customerPhone: string;
  customerZone: string;
  items: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface DashboardData {
  totalFilaments: { count: number; totalRemaining: number; totalValue: number };
  totalGadgets: { count: number; lowStockItems: GadgetItem[] };
  totalOrders: { count: number; pendingOrders: number };
  totalRevenue: number;
  totalExpenses: number;
  profit: number;
  machines: Machine[];
  recentOrders: Order[];
}

type TabId = 'dashboard' | 'stock' | 'costs' | 'orders' | 'finance';

// ============================
// API HELPERS
// ============================

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const token = sessionStorage.getItem('admin_token');
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'Erreur serveur');
  }
  return json.data ?? json;
}

// ============================
// CONSTANTS
// ============================

const FILAMENT_TYPES = ['PLA', 'PETG', 'TPU', 'ABS'];
const GADGET_CATEGORIES = ['gadget', 'packaging', 'other'];
const EXPENSE_CATEGORIES = [
  { value: 'machine', label: 'Machine' },
  { value: 'filament', label: 'Filament' },
  { value: 'gadget', label: 'Gadget' },
  { value: 'electricity', label: 'Électricité' },
  { value: 'packaging', label: 'Emballage' },
  { value: 'delivery', label: 'Livraison' },
  { value: 'other', label: 'Autre' },
];
const REVENUE_SOURCES = [
  { value: 'website_order', label: 'Commande site' },
  { value: 'manual_order', label: 'Commande manuelle' },
  { value: 'other', label: 'Autre' },
];
const ORDER_STATUSES = [
  { value: 'pending', label: 'En attente', color: 'bg-orange-500' },
  { value: 'confirmed', label: 'Confirmée', color: 'bg-blue-500' },
  { value: 'shipped', label: 'Expédiée', color: 'bg-purple-500' },
  { value: 'delivered', label: 'Livrée', color: 'bg-green-500' },
  { value: 'cancelled', label: 'Annulée', color: 'bg-red-500' },
];
const GADGET_SUGGESTIONS = [
  'Aimant Néodyme', 'Clicker MX', 'Chaîne porte-clé', 'Anneau porte-clé',
  'Boîte cadeau', 'Sac cadeau',
];

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="size-5" /> },
  { id: 'stock', label: 'Stock', icon: <Package className="size-5" /> },
  { id: 'costs', label: 'Coûts', icon: <Coins className="size-5" /> },
  { id: 'orders', label: 'Commandes', icon: <ShoppingCart className="size-5" /> },
  { id: 'finance', label: 'Finance', icon: <DollarSign className="size-5" /> },
];

// ============================
// HELPER COMPONENTS
// ============================

function formatTND(amount: number): string {
  return `${amount.toFixed(2)} TND`;
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('fr-TN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function marginColor(margin: number): string {
  if (margin < 20) return 'text-red-400';
  if (margin < 40) return 'text-orange-400';
  return 'text-green-400';
}

function progressColor(pct: number): string {
  if (pct < 25) return 'bg-red-500';
  if (pct < 50) return 'bg-orange-500';
  return 'bg-green-500';
}

function StatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUSES.find(o => o.value === status);
  return (
    <Badge className={`${s?.color || 'bg-gray-500'} text-white border-0 text-[10px] px-1.5 py-0`}>
      {s?.label || status}
    </Badge>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-3">
      <div className="size-12 opacity-40">{icon}</div>
      <p className="text-sm text-center">{message}</p>
    </div>
  );
}

function LoadingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-20 w-full rounded-lg" />
      ))}
    </div>
  );
}

// ============================
// MAIN COMPONENT
// ============================

export function StockClient() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false); // Wait for session restore before rendering
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(false);

  // Restore session from sessionStorage on mount
  useEffect(() => {
    try {
      const savedToken = sessionStorage.getItem('admin_token');
      if (savedToken) {
        // Verify the saved token is still valid
        fetch('/api/auth/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${savedToken}` },
        })
          .then(res => {
            if (res.ok) {
              setIsAuthenticated(true);
            } else {
              sessionStorage.removeItem('admin_token');
            }
          })
          .catch(() => {
            // Network error — keep token, try again later
          })
          .finally(() => setAuthChecked(true));
      } else {
        setAuthChecked(true);
      }
    } catch {
      // sessionStorage not available (SSR, etc.)
      setAuthChecked(true);
    }
  }, []);

  const handleLogin = async () => {
    setAuthLoading(true);
    setAuthError(false);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${password}` },
      });
      if (res.ok) {
        setIsAuthenticated(true);
        sessionStorage.setItem('admin_token', password);
      } else {
        setAuthError(true);
        toast.error('Mot de passe incorrect');
      }
    } catch {
      setAuthError(true);
      toast.error('Erreur de connexion');
    }
    setAuthLoading(false);
  };

  if (!authChecked) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-foreground items-center justify-center p-8">
        <div className="size-16 rounded-2xl bg-primary flex items-center justify-center mb-6 animate-pulse">
          <Zap className="size-8 text-primary-foreground" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-foreground items-center justify-center p-8">
        <div className="size-16 rounded-2xl bg-primary flex items-center justify-center mb-6">
          <Zap className="size-8 text-primary-foreground" />
        </div>
        <h1 className="text-lg font-bold mb-1">Thunder 3D</h1>
        <p className="text-sm text-muted-foreground mb-6">Gestion de Stock</p>
        <div className="w-full max-w-[240px] space-y-3">
          <Input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setAuthError(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
            className="text-center text-lg h-14"
            disabled={authLoading}
          />
          {authError && (
            <p className="text-xs text-destructive text-center">Mot de passe incorrect</p>
          )}
          <Button className="w-full" onClick={handleLogin} disabled={authLoading || !password}>
            {authLoading ? 'Connexion...' : 'Se connecter'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
            <Zap className="size-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground leading-tight">Thunder 3D</h1>
            <p className="text-[10px] text-muted-foreground leading-tight">Gestion de Stock</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard' && <DashboardTab />}
            {activeTab === 'stock' && <StockTab />}
            {activeTab === 'costs' && <CostsTab />}
            {activeTab === 'orders' && <OrdersTab />}
            {activeTab === 'finance' && <FinanceTab />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-lg border-t border-border safe-bottom">
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 py-2 px-3 min-w-[56px] transition-colors ${
                activeTab === tab.id
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-medium">{tab.label}</span>
              {activeTab === tab.id && (
                <motion.div
                  layoutId="tab-indicator"
                  className="absolute bottom-0 h-0.5 w-12 bg-primary rounded-full"
                />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ============================
// TAB 1: DASHBOARD
// ============================

function DashboardTab() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const d = await apiFetch<DashboardData>('/api/stock/dashboard');
      setData(d);
    } catch {
      toast.error('Erreur lors du chargement du dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <LoadingSkeleton count={5} />;
  if (!data) return <EmptyState icon={<BarChart3 />} message="Impossible de charger les données" />;

  const machines = data.machines || [];
  const lowStockItems = data.totalGadgets?.lowStockItems || [];
  const recentOrders = data.recentOrders || [];

  const machinePct = machines.length > 0
    ? machines.reduce((sum, m) => sum + (m.paidPercentage || 0), 0) / machines.length
    : 0;

  // Simple chart data
  const chartData = [
    { name: 'Ce mois', revenus: data.totalRevenue, depenses: data.totalExpenses },
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Refresh */}
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={fetchDashboard}>
          <RefreshCw className="size-4 mr-1" /> Actualiser
        </Button>
      </div>

      {/* Machine ROI */}
      {machines.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cog className="size-4 text-primary" />
              ROI Machine
            </CardTitle>
          </CardHeader>
          <CardContent>
            {machines.map(m => {
              const pct = m.paidPercentage || 0;
              return (
                <div key={m.id} className="mb-3 last:mb-0">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{m.name}</span>
                    <span className="text-muted-foreground">
                      {formatTND(m.paidAmountDinars)} / {formatTND(m.totalCostDinars)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(pct, 100)}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className={`h-full rounded-full ${progressColor(pct)}`}
                      />
                    </div>
                    <span className={`text-xs font-bold ${pct < 25 ? 'text-red-400' : pct < 50 ? 'text-orange-400' : 'text-green-400'}`}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <TrendingUp className="size-4 text-green-400 mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Revenus</p>
            <p className="text-sm font-bold text-green-400">{formatTND(data.totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <TrendingDown className="size-4 text-red-400 mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Dépenses</p>
            <p className="text-sm font-bold text-red-400">{formatTND(data.totalExpenses)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <DollarSign className="size-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Bénéfice</p>
            <p className={`text-sm font-bold ${data.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatTND(data.profit)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alerts */}
      {lowStockItems.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertTriangle className="size-4 text-orange-400" />
              Stock Faible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockItems.map(g => (
                <div key={g.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-orange-400" />
                    {g.name}
                  </span>
                  <span className="text-orange-400 font-medium">
                    {g.quantity}/{g.minQuantity}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Revenue vs Expenses Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Revenus vs Dépenses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--color-muted-foreground)' }} width={45} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [formatTND(value)]}
                />
                <Bar dataKey="revenus" fill="#4ade80" radius={[4, 4, 0, 0]} name="Revenus" />
                <Bar dataKey="depenses" fill="#ef4444" radius={[4, 4, 0, 0]} name="Dépenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ShoppingCart className="size-4 text-primary" />
            Commandes récentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aucune commande</p>
          ) : (
            <div className="space-y-2">
              {recentOrders.map(order => (
                <div key={order.id} className="flex items-center justify-between text-xs py-1.5 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium">{order.customerName}</p>
                    <p className="text-muted-foreground">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{formatTND(order.total / 1000)}</span>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================
// TAB 2: STOCK
// ============================

function StockTab() {
  const [subTab, setSubTab] = useState<'filaments' | 'gadgets'>('filaments');

  return (
    <div className="flex flex-col">
      {/* Sub-tab selector */}
      <div className="flex gap-2 p-4 pb-2">
        <Button
          variant={subTab === 'filaments' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSubTab('filaments')}
          className="flex-1"
        >
          <Package className="size-3.5 mr-1" /> Filaments
        </Button>
        <Button
          variant={subTab === 'gadgets' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSubTab('gadgets')}
          className="flex-1"
        >
          <Box className="size-3.5 mr-1" /> Gadgets
        </Button>
      </div>

      {subTab === 'filaments' ? <FilamentsList /> : <GadgetsList />}
    </div>
  );
}

// -- Filaments Sub-tab --

function FilamentsList() {
  const [filaments, setFilaments] = useState<FilamentSpool[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFilament, setEditingFilament] = useState<FilamentSpool | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<FilamentSpool | null>(null);

  // Form state
  const [formType, setFormType] = useState('PLA');
  const [formColor, setFormColor] = useState('');
  const [formColorHex, setFormColorHex] = useState('#FFFFFF');
  const [formTotalWeight, setFormTotalWeight] = useState(1000);
  const [formRemainingWeight, setFormRemainingWeight] = useState(1000);
  const [formCost, setFormCost] = useState(0);
  const [formSupplier, setFormSupplier] = useState('');

  const fetchFilaments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<FilamentSpool[]>('/api/stock/filaments');
      setFilaments(data);
    } catch {
      toast.error('Erreur lors du chargement des filaments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFilaments(); }, [fetchFilaments]);

  const resetForm = () => {
    setFormType('PLA');
    setFormColor('');
    setFormColorHex('#FFFFFF');
    setFormTotalWeight(1000);
    setFormRemainingWeight(1000);
    setFormCost(0);
    setFormSupplier('');
    setEditingFilament(null);
  };

  const openEdit = (f: FilamentSpool) => {
    setEditingFilament(f);
    setFormType(f.type);
    setFormColor(f.color);
    setFormColorHex(f.colorHex);
    setFormTotalWeight(f.totalWeightG);
    setFormRemainingWeight(f.remainingWeightG);
    setFormCost(f.costDinars);
    setFormSupplier(f.supplier);
    setDialogOpen(true);
  };

  const openAdd = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formColor.trim()) {
      toast.error('La couleur est requise');
      return;
    }
    try {
      const body = {
        type: formType,
        color: formColor,
        colorHex: formColorHex,
        totalWeightG: formTotalWeight,
        remainingWeightG: formRemainingWeight,
        costDinars: formCost,
        supplier: formSupplier,
      };

      if (editingFilament) {
        await apiFetch(`/api/stock/filaments/${editingFilament.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        toast.success('Filament mis à jour');
      } else {
        await apiFetch('/api/stock/filaments', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        toast.success('Filament ajouté');
      }
      setDialogOpen(false);
      resetForm();
      fetchFilaments();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await apiFetch(`/api/stock/filaments/${deleteConfirm.id}`, { method: 'DELETE' });
      toast.success('Filament supprimé');
      setDeleteConfirm(null);
      fetchFilaments();
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold">Filaments ({filaments.length})</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={fetchFilaments}>
            <RefreshCw className="size-3.5" />
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-3.5 mr-1" /> Ajouter
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : filaments.length === 0 ? (
        <EmptyState icon={<Package />} message="Aucun filament. Ajoutez votre premier filament !" />
      ) : (
        <div className="space-y-3">
          {filaments.map(f => {
            const pct = f.totalWeightG > 0 ? (f.remainingWeightG / f.totalWeightG) * 100 : 0;
            return (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className="cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => openEdit(f)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="size-4 rounded-full border border-border shrink-0"
                          style={{ backgroundColor: f.colorHex }}
                        />
                        <div>
                          <p className="text-sm font-medium">{f.color}</p>
                          <p className="text-[10px] text-muted-foreground">{f.type} • {f.supplier || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirm(f); }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${progressColor(pct)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {f.remainingWeightG}/{f.totalWeightG}g
                      </span>
                    </div>
                    <p className="text-xs font-medium text-primary">{formatTND(f.costDinars)}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setDialogOpen(open); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingFilament ? 'Modifier le filament' : 'Ajouter un filament'}</DialogTitle>
            <DialogDescription>
              {editingFilament ? 'Modifiez les informations du filament' : 'Entrez les informations du nouveau filament'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Type</Label>
              <Select value={formType} onValueChange={setFormType}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FILAMENT_TYPES.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Couleur</Label>
              <Input className="mt-1" value={formColor} onChange={e => setFormColor(e.target.value)} placeholder="Ex: Rouge" />
            </div>
            <div>
              <Label>Couleur HEX</Label>
              <div className="flex gap-2 mt-1">
                <Input value={formColorHex} onChange={e => setFormColorHex(e.target.value)} className="flex-1" />
                <input
                  type="color"
                  value={formColorHex}
                  onChange={e => setFormColorHex(e.target.value)}
                  className="size-9 rounded border border-border cursor-pointer bg-transparent"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Poids total (g)</Label>
                <Input type="number" className="mt-1" value={formTotalWeight} onChange={e => setFormTotalWeight(Number(e.target.value))} />
              </div>
              <div>
                <Label>Poids restant (g)</Label>
                <Input type="number" className="mt-1" value={formRemainingWeight} onChange={e => setFormRemainingWeight(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Coût (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={formCost} onChange={e => setFormCost(Number(e.target.value))} />
            </div>
            <div>
              <Label>Fournisseur</Label>
              <Input className="mt-1" value={formSupplier} onChange={e => setFormSupplier(e.target.value)} placeholder="Ex: Amazon, AliExpress" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
            <Button onClick={handleSubmit}>{editingFilament ? 'Modifier' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce filament ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le filament &quot;{deleteConfirm?.color}&quot; sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// -- Gadgets Sub-tab --

function GadgetsList() {
  const [gadgets, setGadgets] = useState<GadgetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGadget, setEditingGadget] = useState<GadgetItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<GadgetItem | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('gadget');
  const [formQuantity, setFormQuantity] = useState(0);
  const [formMinQuantity, setFormMinQuantity] = useState(10);
  const [formCostPerUnit, setFormCostPerUnit] = useState(0);
  const [formSupplier, setFormSupplier] = useState('');

  const fetchGadgets = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<GadgetItem[]>('/api/stock/gadgets');
      setGadgets(data);
    } catch {
      toast.error('Erreur lors du chargement des gadgets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchGadgets(); }, [fetchGadgets]);

  const resetForm = () => {
    setFormName('');
    setFormCategory('gadget');
    setFormQuantity(0);
    setFormMinQuantity(10);
    setFormCostPerUnit(0);
    setFormSupplier('');
    setEditingGadget(null);
  };

  const openEdit = (g: GadgetItem) => {
    setEditingGadget(g);
    setFormName(g.name);
    setFormCategory(g.category);
    setFormQuantity(g.quantity);
    setFormMinQuantity(g.minQuantity);
    setFormCostPerUnit(g.costPerUnit);
    setFormSupplier(g.supplier);
    setDialogOpen(true);
  };

  const openAdd = () => {
    resetForm();
    setDialogOpen(true);
  };

  const selectSuggestion = (name: string) => {
    setFormName(name);
  };

  const handleSubmit = async () => {
    if (!formName.trim()) {
      toast.error('Le nom est requis');
      return;
    }
    try {
      const body = {
        name: formName,
        category: formCategory,
        quantity: formQuantity,
        minQuantity: formMinQuantity,
        costPerUnit: formCostPerUnit,
        supplier: formSupplier,
      };

      if (editingGadget) {
        await apiFetch(`/api/stock/gadgets/${editingGadget.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        toast.success('Gadget mis à jour');
      } else {
        await apiFetch('/api/stock/gadgets', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        toast.success('Gadget ajouté');
      }
      setDialogOpen(false);
      resetForm();
      fetchGadgets();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await apiFetch(`/api/stock/gadgets/${deleteConfirm.id}`, { method: 'DELETE' });
      toast.success('Gadget supprimé');
      setDeleteConfirm(null);
      fetchGadgets();
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold">Gadgets ({gadgets.length})</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={fetchGadgets}>
            <RefreshCw className="size-3.5" />
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-3.5 mr-1" /> Ajouter
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : gadgets.length === 0 ? (
        <EmptyState icon={<Box />} message="Aucun gadget. Ajoutez votre premier gadget !" />
      ) : (
        <div className="space-y-3">
          {gadgets.map(g => {
            const pct = g.minQuantity > 0 ? Math.min((g.quantity / g.minQuantity) * 100, 100) : 100;
            const isLow = g.quantity < g.minQuantity;
            return (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className={`cursor-pointer hover:border-primary/50 transition-colors ${isLow ? 'border-red-500/50' : ''}`}
                  onClick={() => openEdit(g)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium flex items-center gap-2">
                          {g.name}
                          {isLow && <AlertTriangle className="size-3.5 text-red-400" />}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {g.category === 'gadget' ? 'Gadget' : g.category === 'packaging' ? 'Emballage' : 'Autre'}
                          {g.supplier ? ` • ${g.supplier}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirm(g); }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isLow ? 'bg-red-500' : progressColor(pct)}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className={`text-[10px] ${isLow ? 'text-red-400 font-medium' : 'text-muted-foreground'}`}>
                        {g.quantity}/{g.minQuantity}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-primary">{formatTND(g.costPerUnit)} / unité</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setDialogOpen(open); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGadget ? 'Modifier le gadget' : 'Ajouter un gadget'}</DialogTitle>
            <DialogDescription>
              {editingGadget ? 'Modifiez les informations du gadget' : 'Entrez les informations du nouveau gadget'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {!editingGadget && (
              <div>
                <Label>Suggestions rapides</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {GADGET_SUGGESTIONS.map(s => (
                    <Button
                      key={s}
                      variant="outline"
                      size="sm"
                      className="text-[11px] h-7"
                      onClick={() => selectSuggestion(s)}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <Label>Nom</Label>
              <Input className="mt-1" value={formName} onChange={e => setFormName(e.target.value)} placeholder="Ex: Aimant Néodyme" />
            </div>
            <div>
              <Label>Catégorie</Label>
              <Select value={formCategory} onValueChange={setFormCategory}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="gadget">Gadget</SelectItem>
                  <SelectItem value="packaging">Emballage</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Quantité</Label>
                <Input type="number" className="mt-1" value={formQuantity} onChange={e => setFormQuantity(Number(e.target.value))} />
              </div>
              <div>
                <Label>Quantité min</Label>
                <Input type="number" className="mt-1" value={formMinQuantity} onChange={e => setFormMinQuantity(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Coût unitaire (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={formCostPerUnit} onChange={e => setFormCostPerUnit(Number(e.target.value))} />
            </div>
            <div>
              <Label>Fournisseur</Label>
              <Input className="mt-1" value={formSupplier} onChange={e => setFormSupplier(e.target.value)} placeholder="Ex: AliExpress" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
            <Button onClick={handleSubmit}>{editingGadget ? 'Modifier' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce gadget ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le gadget &quot;{deleteConfirm?.name}&quot; sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============================
// TAB 3: COÛTS
// ============================

function CostsTab() {
  const [costs, setCosts] = useState<ProductCost[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<ProductCost | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<ProductCost | null>(null);

  // Form state
  const [formProductName, setFormProductName] = useState('');
  const [formFilamentType, setFormFilamentType] = useState('PLA');
  const [formFilamentGrams, setFormFilamentGrams] = useState(0);
  const [formPrintTimeMin, setFormPrintTimeMin] = useState(0);
  const [formPackagingCost, setFormPackagingCost] = useState(0);
  const [formElectricityCost, setFormElectricityCost] = useState(0);
  const [formSellingPrice, setFormSellingPrice] = useState(0);
  const [formNotes, setFormNotes] = useState('');
  const [formGadgetCosts, setFormGadgetCosts] = useState<GadgetCostEntry[]>([]);

  const fetchCosts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<ProductCost[]>('/api/stock/costs');
      setCosts(data);
    } catch {
      toast.error('Erreur lors du chargement des coûts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCosts(); }, [fetchCosts]);

  const resetForm = () => {
    setFormProductName('');
    setFormFilamentType('PLA');
    setFormFilamentGrams(0);
    setFormPrintTimeMin(0);
    setFormPackagingCost(0);
    setFormElectricityCost(0);
    setFormSellingPrice(0);
    setFormNotes('');
    setFormGadgetCosts([]);
    setEditingCost(null);
  };

  const openEdit = (c: ProductCost) => {
    setEditingCost(c);
    setFormProductName(c.productName);
    setFormFilamentType(c.filamentType);
    setFormFilamentGrams(c.filamentGrams);
    setFormPrintTimeMin(c.printTimeMin);
    setFormPackagingCost(c.packagingCost);
    setFormElectricityCost(c.electricityCost);
    setFormSellingPrice(c.sellingPrice);
    setFormNotes(c.notes);
    try {
      setFormGadgetCosts(JSON.parse(c.gadgetCostsJson || '[]'));
    } catch {
      setFormGadgetCosts([]);
    }
    setDialogOpen(true);
  };

  const openAdd = () => {
    resetForm();
    setDialogOpen(true);
  };

  const addGadgetCostEntry = () => {
    setFormGadgetCosts(prev => [...prev, { name: '', quantity: 1, costPerUnit: 0 }]);
  };

  const removeGadgetCostEntry = (index: number) => {
    setFormGadgetCosts(prev => prev.filter((_, i) => i !== index));
  };

  const updateGadgetCostEntry = (index: number, field: keyof GadgetCostEntry, value: string | number) => {
    setFormGadgetCosts(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const handleSubmit = async () => {
    if (!formProductName.trim()) {
      toast.error('Le nom du produit est requis');
      return;
    }
    try {
      const body = {
        productName: formProductName,
        filamentType: formFilamentType,
        filamentGrams: formFilamentGrams,
        printTimeMin: formPrintTimeMin,
        packagingCost: formPackagingCost,
        electricityCost: formElectricityCost,
        sellingPrice: formSellingPrice,
        gadgetCostsJson: JSON.stringify(formGadgetCosts),
        notes: formNotes,
      };

      if (editingCost) {
        await apiFetch(`/api/stock/costs/${editingCost.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
        toast.success('Coût produit mis à jour');
      } else {
        await apiFetch('/api/stock/costs', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        toast.success('Coût produit ajouté');
      }
      setDialogOpen(false);
      resetForm();
      fetchCosts();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await apiFetch(`/api/stock/costs/${deleteConfirm.id}`, { method: 'DELETE' });
      toast.success('Coût produit supprimé');
      setDeleteConfirm(null);
      fetchCosts();
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold">Coûts Produits ({costs.length})</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={fetchCosts}>
            <RefreshCw className="size-3.5" />
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="size-3.5 mr-1" /> Ajouter
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : costs.length === 0 ? (
        <EmptyState icon={<Coins />} message="Aucun coût produit. Calculez votre premier produit !" />
      ) : (
        <div className="space-y-3">
          {costs.map(c => {
            const isExpanded = expandedId === c.id;
            let gadgetItems: GadgetCostEntry[] = [];
            try { gadgetItems = JSON.parse(c.gadgetCostsJson || '[]'); } catch { /* empty */ }

            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="overflow-hidden">
                  <CardContent className="p-4">
                    <div
                      className="flex items-start justify-between cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : c.id)}
                    >
                      <div>
                        <p className="text-sm font-medium">{c.productName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">Vente: {formatTND(c.sellingPrice)}</span>
                          <span className="text-xs text-muted-foreground">Coût: {formatTND(c.totalCost)}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          <span className={`text-xs font-bold ${marginColor(c.profitMargin)}`}>
                            Marge: {c.profitMargin.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-7 p-0 text-muted-foreground"
                          onClick={(e) => { e.stopPropagation(); openEdit(c); }}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirm(c); }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                        {isExpanded ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <Separator className="my-3" />
                          <div className="space-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Filament ({c.filamentType})</span>
                              <span>{c.filamentGrams}g</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Temps d&apos;impression</span>
                              <span>{c.printTimeMin} min</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Électricité</span>
                              <span>{formatTND(c.electricityCost)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Emballage</span>
                              <span>{formatTND(c.packagingCost)}</span>
                            </div>
                            {gadgetItems.map((g, i) => (
                              <div key={i} className="flex justify-between">
                                <span className="text-muted-foreground">Gadget: {g.name}</span>
                                <span>{g.quantity}x {formatTND(g.costPerUnit)}</span>
                              </div>
                            ))}
                            <Separator className="my-1" />
                            <div className="flex justify-between font-medium">
                              <span>Coût total</span>
                              <span>{formatTND(c.totalCost)}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                              <span>Prix de vente</span>
                              <span>{formatTND(c.sellingPrice)}</span>
                            </div>
                            <div className="flex justify-between font-bold">
                              <span>Marge</span>
                              <span className={marginColor(c.profitMargin)}>{c.profitMargin.toFixed(1)}%</span>
                            </div>
                            {c.notes && (
                              <p className="text-muted-foreground italic mt-2">{c.notes}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setDialogOpen(open); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCost ? 'Modifier le coût' : 'Ajouter un coût produit'}</DialogTitle>
            <DialogDescription>
              Le coût total et la marge seront calculés automatiquement
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nom du produit</Label>
              <Input className="mt-1" value={formProductName} onChange={e => setFormProductName(e.target.value)} placeholder="Ex: Porte-clé Renard" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type filament</Label>
                <Select value={formFilamentType} onValueChange={setFormFilamentType}>
                  <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FILAMENT_TYPES.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Grammes filament</Label>
                <Input type="number" className="mt-1" value={formFilamentGrams} onChange={e => setFormFilamentGrams(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Temps d&apos;impression (min)</Label>
                <Input type="number" className="mt-1" value={formPrintTimeMin} onChange={e => setFormPrintTimeMin(Number(e.target.value))} />
              </div>
              <div>
                <Label>Coût électricité (TND)</Label>
                <Input type="number" step="0.01" className="mt-1" value={formElectricityCost} onChange={e => setFormElectricityCost(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Coût emballage (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={formPackagingCost} onChange={e => setFormPackagingCost(Number(e.target.value))} />
            </div>

            {/* Gadget Costs Dynamic List */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Gadgets utilisés</Label>
                <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={addGadgetCostEntry}>
                  <Plus className="size-3 mr-1" /> Ajouter
                </Button>
              </div>
              {formGadgetCosts.length === 0 ? (
                <p className="text-xs text-muted-foreground">Aucun gadget ajouté</p>
              ) : (
                <div className="space-y-2">
                  {formGadgetCosts.map((g, i) => (
                    <div key={i} className="flex gap-2 items-end">
                      <div className="flex-1">
                        <Input
                          placeholder="Nom"
                          value={g.name}
                          onChange={e => updateGadgetCostEntry(i, 'name', e.target.value)}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="w-16">
                        <Input
                          type="number"
                          placeholder="Qté"
                          value={g.quantity}
                          onChange={e => updateGadgetCostEntry(i, 'quantity', Number(e.target.value))}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="w-20">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Coût"
                          value={g.costPerUnit}
                          onChange={e => updateGadgetCostEntry(i, 'costPerUnit', Number(e.target.value))}
                          className="h-8 text-xs"
                        />
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="size-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() => removeGadgetCostEntry(i)}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <Label>Prix de vente (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={formSellingPrice} onChange={e => setFormSellingPrice(Number(e.target.value))} />
            </div>
            <div>
              <Label>Notes</Label>
              <Input className="mt-1" value={formNotes} onChange={e => setFormNotes(e.target.value)} placeholder="Notes optionnelles" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Annuler</Button>
            <Button onClick={handleSubmit}>{editingCost ? 'Modifier' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce coût ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le coût de &quot;{deleteConfirm?.productName}&quot; sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============================
// TAB 4: COMMANDES
// ============================

function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Form state for manual order
  const [formCustomerName, setFormCustomerName] = useState('');
  const [formCustomerPhone, setFormCustomerPhone] = useState('');
  const [formCustomerZone, setFormCustomerZone] = useState('');
  const [formItems, setFormItems] = useState('');
  const [formSubtotal, setFormSubtotal] = useState(0);
  const [formDeliveryFee, setFormDeliveryFee] = useState(0);
  const [formTotal, setFormTotal] = useState(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Order[]>('/api/orders');
      setOrders(data);
    } catch {
      toast.error('Erreur lors du chargement des commandes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const resetForm = () => {
    setFormCustomerName('');
    setFormCustomerPhone('');
    setFormCustomerZone('');
    setFormItems('');
    setFormSubtotal(0);
    setFormDeliveryFee(0);
    setFormTotal(0);
  };

  const handleAddManualOrder = async () => {
    if (!formCustomerName.trim() || !formCustomerPhone.trim() || !formCustomerZone.trim()) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }
    try {
      const itemsArray = formItems
        ? formItems.split('\n').filter(l => l.trim()).map(l => ({ name: l.trim(), qty: 1 }))
        : [{ name: 'Commande manuelle', qty: 1 }];

      await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: formCustomerName,
          customerPhone: formCustomerPhone,
          customerZone: formCustomerZone,
          items: itemsArray,
          subtotal: formSubtotal * 1000,
          deliveryFee: formDeliveryFee * 1000,
          total: formTotal * 1000,
        }),
      });
      toast.success('Commande ajoutée');
      setDialogOpen(false);
      resetForm();
      fetchOrders();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const markAsDelivered = async (order: Order) => {
    try {
      await apiFetch(`/api/orders/${order.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'delivered' }),
      });
      // Auto-create revenue entry
      await apiFetch('/api/stock/revenue', {
        method: 'POST',
        body: JSON.stringify({
          source: order.status === 'pending' ? 'manual_order' : 'website_order',
          orderId: order.id,
          description: `Commande #${order.id} - ${order.customerName}`,
          amount: order.total / 1000,
        }),
      });
      toast.success('Commande marquée comme livrée et revenu enregistré');
      fetchOrders();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      toast.success('Statut mis à jour');
      fetchOrders();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold">Commandes ({orders.length})</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={fetchOrders}>
            <RefreshCw className="size-3.5" />
          </Button>
          <Button size="sm" onClick={() => { resetForm(); setDialogOpen(true); }}>
            <Plus className="size-3.5 mr-1" /> Ajouter
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : orders.length === 0 ? (
        <EmptyState icon={<ShoppingCart />} message="Aucune commande pour le moment" />
      ) : (
        <div className="space-y-3">
          {orders.map(order => {
            const isExpanded = expandedId === order.id;
            let itemsList: Array<{ name: string; qty?: number; price?: number }> = [];
            try { itemsList = JSON.parse(order.items); } catch { itemsList = [{ name: order.items }]; }

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="overflow-hidden">
                  <CardContent className="p-4">
                    <div
                      className="flex items-start justify-between cursor-pointer"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    >
                      <div>
                        <p className="text-sm font-medium">#{order.id} - {order.customerName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">{order.customerZone}</span>
                          <span className="text-xs text-muted-foreground">•</span>
                          <span className="text-xs text-muted-foreground">{itemsList.length} article(s)</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{formatTND(order.total / 1000)}</span>
                        <StatusBadge status={order.status} />
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <Separator className="my-3" />
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Téléphone</span>
                              <span>{order.customerPhone}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Zone</span>
                              <span>{order.customerZone}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Date</span>
                              <span>{formatDate(order.createdAt)}</span>
                            </div>
                            <Separator className="my-1" />
                            <p className="font-medium">Articles:</p>
                            {itemsList.map((item, i) => (
                              <div key={i} className="flex justify-between pl-2">
                                <span>{item.name}{item.qty ? ` x${item.qty}` : ''}</span>
                                {item.price && <span>{formatTND(item.price / 1000)}</span>}
                              </div>
                            ))}
                            <Separator className="my-1" />
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Sous-total</span>
                              <span>{formatTND(order.subtotal / 1000)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Livraison</span>
                              <span>{formatTND(order.deliveryFee / 1000)}</span>
                            </div>
                            <div className="flex justify-between font-bold">
                              <span>Total</span>
                              <span>{formatTND(order.total / 1000)}</span>
                            </div>

                            {/* Status actions */}
                            <div className="flex flex-wrap gap-2 mt-3">
                              {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                <Button
                                  size="sm"
                                  className="h-8 text-xs bg-green-600 hover:bg-green-700"
                                  onClick={() => markAsDelivered(order)}
                                >
                                  <PackageCheck className="size-3.5 mr-1" /> Marquer livrée
                                </Button>
                              )}
                              {order.status === 'pending' && (
                                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => updateOrderStatus(order.id, 'confirmed')}>
                                  Confirmer
                                </Button>
                              )}
                              {order.status === 'confirmed' && (
                                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => updateOrderStatus(order.id, 'shipped')}>
                                  Expédier
                                </Button>
                              )}
                              {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                <Button size="sm" variant="outline" className="h-8 text-xs text-red-400 hover:text-red-300" onClick={() => updateOrderStatus(order.id, 'cancelled')}>
                                  Annuler
                                </Button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add Manual Order Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Commande manuelle</DialogTitle>
            <DialogDescription>Ajouter une commande hors ligne</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nom du client</Label>
              <Input className="mt-1" value={formCustomerName} onChange={e => setFormCustomerName(e.target.value)} />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input className="mt-1" value={formCustomerPhone} onChange={e => setFormCustomerPhone(e.target.value)} />
            </div>
            <div>
              <Label>Zone</Label>
              <Input className="mt-1" value={formCustomerZone} onChange={e => setFormCustomerZone(e.target.value)} />
            </div>
            <div>
              <Label>Articles (un par ligne)</Label>
              <textarea
                className="w-full mt-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm min-h-[60px] focus:outline-none focus:ring-2 focus:ring-ring"
                value={formItems}
                onChange={e => setFormItems(e.target.value)}
                placeholder="Porte-clé Renard&#10;Fidget Clicker"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Sous-total (TND)</Label>
                <Input type="number" step="0.01" className="mt-1" value={formSubtotal} onChange={e => setFormSubtotal(Number(e.target.value))} />
              </div>
              <div>
                <Label>Livraison (TND)</Label>
                <Input type="number" step="0.01" className="mt-1" value={formDeliveryFee} onChange={e => setFormDeliveryFee(Number(e.target.value))} />
              </div>
              <div>
                <Label>Total (TND)</Label>
                <Input type="number" step="0.01" className="mt-1" value={formTotal} onChange={e => setFormTotal(Number(e.target.value))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleAddManualOrder}>Ajouter</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================
// TAB 5: FINANCE
// ============================

function FinanceTab() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [revenues, setRevenues] = useState<RevenueEntry[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [financeSubTab, setFinanceSubTab] = useState<'overview' | 'expenses' | 'revenue'>('overview');

  // Expense form
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteExpenseConfirm, setDeleteExpenseConfirm] = useState<Expense | null>(null);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState(0);
  const [expCategory, setExpCategory] = useState('other');
  const [expDate, setExpDate] = useState('');

  // Revenue form
  const [revenueDialogOpen, setRevenueDialogOpen] = useState(false);
  const [editingRevenue, setEditingRevenue] = useState<RevenueEntry | null>(null);
  const [deleteRevenueConfirm, setDeleteRevenueConfirm] = useState<RevenueEntry | null>(null);
  const [revSource, setRevSource] = useState('other');
  const [revDesc, setRevDesc] = useState('');
  const [revAmount, setRevAmount] = useState(0);
  const [revDate, setRevDate] = useState('');

  // Machine payment form
  const [machinePaymentDialog, setMachinePaymentDialog] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  const fetchFinance = useCallback(async () => {
    setLoading(true);
    try {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999).toISOString();

      const [expData, revData, machData] = await Promise.all([
        apiFetch<Expense[]>(`/api/stock/expenses?from=${from}&to=${to}`),
        apiFetch<RevenueEntry[]>(`/api/stock/revenue?from=${from}&to=${to}`),
        apiFetch<Machine[]>('/api/stock/machines'),
      ]);
      setExpenses(expData);
      setRevenues(revData);
      setMachines(machData);
    } catch {
      toast.error('Erreur lors du chargement des données financières');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFinance(); }, [fetchFinance]);

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalRevenues = revenues.reduce((s, r) => s + r.amount, 0);
  const netProfit = totalRevenues - totalExpenses;

  // Chart data - last 6 months (simplified: just show current month)
  const chartData = [
    { name: 'Ce mois', revenus: totalRevenues, depenses: totalExpenses },
  ];

  // Expense CRUD
  const resetExpenseForm = () => {
    setExpDesc('');
    setExpAmount(0);
    setExpCategory('other');
    setExpDate(new Date().toISOString().slice(0, 10));
    setEditingExpense(null);
  };

  const handleExpenseSubmit = async () => {
    if (!expDesc.trim()) { toast.error('Description requise'); return; }
    if (expAmount <= 0) { toast.error('Montant doit être positif'); return; }
    try {
      const body = {
        description: expDesc,
        amount: expAmount,
        category: expCategory,
        date: expDate || new Date().toISOString(),
      };
      if (editingExpense) {
        await apiFetch(`/api/stock/expenses/${editingExpense.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Dépense mise à jour');
      } else {
        await apiFetch('/api/stock/expenses', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Dépense ajoutée');
      }
      setExpenseDialogOpen(false);
      resetExpenseForm();
      fetchFinance();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleDeleteExpense = async () => {
    if (!deleteExpenseConfirm) return;
    try {
      await apiFetch(`/api/stock/expenses/${deleteExpenseConfirm.id}`, { method: 'DELETE' });
      toast.success('Dépense supprimée');
      setDeleteExpenseConfirm(null);
      fetchFinance();
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  // Revenue CRUD
  const resetRevenueForm = () => {
    setRevSource('other');
    setRevDesc('');
    setRevAmount(0);
    setRevDate(new Date().toISOString().slice(0, 10));
    setEditingRevenue(null);
  };

  const handleRevenueSubmit = async () => {
    if (revAmount <= 0) { toast.error('Montant doit être positif'); return; }
    try {
      const body = {
        source: revSource,
        description: revDesc,
        amount: revAmount,
        date: revDate || new Date().toISOString(),
      };
      if (editingRevenue) {
        await apiFetch(`/api/stock/revenue/${editingRevenue.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Revenu mis à jour');
      } else {
        await apiFetch('/api/stock/revenue', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Revenu ajouté');
      }
      setRevenueDialogOpen(false);
      resetRevenueForm();
      fetchFinance();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleDeleteRevenue = async () => {
    if (!deleteRevenueConfirm) return;
    try {
      await apiFetch(`/api/stock/revenue/${deleteRevenueConfirm.id}`, { method: 'DELETE' });
      toast.success('Revenu supprimé');
      setDeleteRevenueConfirm(null);
      fetchFinance();
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  // Machine payment
  const handleMachinePayment = async () => {
    if (!selectedMachine || paymentAmount <= 0) { toast.error('Montant invalide'); return; }
    try {
      await apiFetch(`/api/stock/machines/${selectedMachine.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          paidAmountDinars: selectedMachine.paidAmountDinars + paymentAmount,
        }),
      });
      toast.success('Paiement enregistré');
      setMachinePaymentDialog(false);
      setSelectedMachine(null);
      setPaymentAmount(0);
      fetchFinance();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    }
  };

  if (loading) return <LoadingSkeleton count={5} />;

  return (
    <div className="p-4 space-y-4">
      {/* Refresh */}
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={fetchFinance}>
          <RefreshCw className="size-4 mr-1" /> Actualiser
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <TrendingUp className="size-4 text-green-400 mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Revenus</p>
            <p className="text-sm font-bold text-green-400">{formatTND(totalRevenues)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <TrendingDown className="size-4 text-red-400 mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Dépenses</p>
            <p className="text-sm font-bold text-red-400">{formatTND(totalExpenses)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <DollarSign className="size-4 text-primary mx-auto mb-1" />
            <p className="text-[10px] text-muted-foreground">Bénéfice</p>
            <p className={`text-sm font-bold ${netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatTND(netProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Aperçu mensuel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--color-muted-foreground)' }} width={45} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [formatTND(value)]}
                />
                <Bar dataKey="revenus" fill="#4ade80" radius={[4, 4, 0, 0]} name="Revenus" />
                <Bar dataKey="depenses" fill="#ef4444" radius={[4, 4, 0, 0]} name="Dépenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Machine Progress */}
      {machines.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cog className="size-4 text-primary" />
              Machines - Paiement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {machines.map(m => {
                const pct = m.totalCostDinars > 0 ? (m.paidAmountDinars / m.totalCostDinars) * 100 : 0;
                return (
                  <div key={m.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium">{m.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">
                          {formatTND(m.paidAmountDinars)} / {formatTND(m.totalCostDinars)}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 text-[10px] px-2"
                          onClick={() => {
                            setSelectedMachine(m);
                            setPaymentAmount(0);
                            setMachinePaymentDialog(true);
                          }}
                        >
                          <Plus className="size-3 mr-0.5" /> Paiement
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2.5 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(pct, 100)}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full ${progressColor(pct)}`}
                        />
                      </div>
                      <span className={`text-[10px] font-bold ${pct < 25 ? 'text-red-400' : pct < 50 ? 'text-orange-400' : 'text-green-400'}`}>
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sub-tab selector for expenses/revenue lists */}
      <div className="flex gap-2">
        <Button
          variant={financeSubTab === 'overview' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFinanceSubTab('overview')}
          className="flex-1"
        >
          Aperçu
        </Button>
        <Button
          variant={financeSubTab === 'expenses' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFinanceSubTab('expenses')}
          className="flex-1"
        >
          Dépenses
        </Button>
        <Button
          variant={financeSubTab === 'revenue' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFinanceSubTab('revenue')}
          className="flex-1"
        >
          Revenus
        </Button>
      </div>

      {/* Expenses List */}
      {financeSubTab === 'expenses' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">Dépenses ({expenses.length})</h3>
            <Button size="sm" onClick={() => { resetExpenseForm(); setExpenseDialogOpen(true); }}>
              <Plus className="size-3.5 mr-1" /> Ajouter
            </Button>
          </div>
          {expenses.length === 0 ? (
            <EmptyState icon={<TrendingDown />} message="Aucune dépense ce mois" />
          ) : (
            <div className="space-y-2">
              {expenses.map(e => (
                <Card key={e.id} className="overflow-hidden">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium">{e.description}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {EXPENSE_CATEGORIES.find(c => c.value === e.category)?.label || e.category} • {formatDate(e.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-red-400">{formatTND(e.amount)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0 text-muted-foreground"
                          onClick={() => {
                            setEditingExpense(e);
                            setExpDesc(e.description);
                            setExpAmount(e.amount);
                            setExpCategory(e.category);
                            setExpDate(e.date ? new Date(e.date).toISOString().slice(0, 10) : '');
                            setExpenseDialogOpen(true);
                          }}
                        >
                          <Pencil className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteExpenseConfirm(e)}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Revenue List */}
      {financeSubTab === 'revenue' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">Revenus ({revenues.length})</h3>
            <Button size="sm" onClick={() => { resetRevenueForm(); setRevenueDialogOpen(true); }}>
              <Plus className="size-3.5 mr-1" /> Ajouter
            </Button>
          </div>
          {revenues.length === 0 ? (
            <EmptyState icon={<TrendingUp />} message="Aucun revenu ce mois" />
          ) : (
            <div className="space-y-2">
              {revenues.map(r => (
                <Card key={r.id} className="overflow-hidden">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium">{r.description || REVENUE_SOURCES.find(s => s.value === r.source)?.label}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {REVENUE_SOURCES.find(s => s.value === r.source)?.label || r.source} • {formatDate(r.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-green-400">{formatTND(r.amount)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0 text-muted-foreground"
                          onClick={() => {
                            setEditingRevenue(r);
                            setRevSource(r.source);
                            setRevDesc(r.description);
                            setRevAmount(r.amount);
                            setRevDate(r.date ? new Date(r.date).toISOString().slice(0, 10) : '');
                            setRevenueDialogOpen(true);
                          }}
                        >
                          <Pencil className="size-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="size-6 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteRevenueConfirm(r)}
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Overview sub-tab - summary of both */}
      {financeSubTab === 'overview' && (
        <div className="space-y-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Résumé du mois</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total revenus</span>
                  <span className="text-green-400 font-medium">{formatTND(totalRevenues)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total dépenses</span>
                  <span className="text-red-400 font-medium">{formatTND(totalExpenses)}</span>
                </div>
                <Separator className="my-1" />
                <div className="flex justify-between font-bold">
                  <span>Bénéfice net</span>
                  <span className={netProfit >= 0 ? 'text-green-400' : 'text-red-400'}>{formatTND(netProfit)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick expense add */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => { resetExpenseForm(); setExpenseDialogOpen(true); }}>
              <Plus className="size-3.5 mr-1" /> Dépense
            </Button>
            <Button variant="outline" size="sm" className="flex-1" onClick={() => { resetRevenueForm(); setRevenueDialogOpen(true); }}>
              <Plus className="size-3.5 mr-1" /> Revenu
            </Button>
          </div>
        </div>
      )}

      {/* Expense Dialog */}
      <Dialog open={expenseDialogOpen} onOpenChange={(open) => { if (!open) resetExpenseForm(); setExpenseDialogOpen(open); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingExpense ? 'Modifier la dépense' : 'Ajouter une dépense'}</DialogTitle>
            <DialogDescription>Entrez les informations de la dépense</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Description</Label>
              <Input className="mt-1" value={expDesc} onChange={e => setExpDesc(e.target.value)} placeholder="Ex: Achat filament" />
            </div>
            <div>
              <Label>Montant (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={expAmount} onChange={e => setExpAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Catégorie</Label>
              <Select value={expCategory} onValueChange={setExpCategory}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" className="mt-1" value={expDate} onChange={e => setExpDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setExpenseDialogOpen(false); resetExpenseForm(); }}>Annuler</Button>
            <Button onClick={handleExpenseSubmit}>{editingExpense ? 'Modifier' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revenue Dialog */}
      <Dialog open={revenueDialogOpen} onOpenChange={(open) => { if (!open) resetRevenueForm(); setRevenueDialogOpen(open); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRevenue ? 'Modifier le revenu' : 'Ajouter un revenu'}</DialogTitle>
            <DialogDescription>Entrez les informations du revenu</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Source</Label>
              <Select value={revSource} onValueChange={setRevSource}>
                <SelectTrigger className="w-full mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REVENUE_SOURCES.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <Input className="mt-1" value={revDesc} onChange={e => setRevDesc(e.target.value)} placeholder="Ex: Commande #12" />
            </div>
            <div>
              <Label>Montant (TND)</Label>
              <Input type="number" step="0.01" className="mt-1" value={revAmount} onChange={e => setRevAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" className="mt-1" value={revDate} onChange={e => setRevDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRevenueDialogOpen(false); resetRevenueForm(); }}>Annuler</Button>
            <Button onClick={handleRevenueSubmit}>{editingRevenue ? 'Modifier' : 'Ajouter'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Machine Payment Dialog */}
      <Dialog open={machinePaymentDialog} onOpenChange={setMachinePaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Paiement Machine</DialogTitle>
            <DialogDescription>
              Ajouter un paiement pour {selectedMachine?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedMachine && (
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Coût total: {formatTND(selectedMachine.totalCostDinars)}</p>
                <p>Déjà payé: {formatTND(selectedMachine.paidAmountDinars)}</p>
                <p>Reste: {formatTND(selectedMachine.totalCostDinars - selectedMachine.paidAmountDinars)}</p>
              </div>
            )}
            <div>
              <Label>Montant du paiement (TND)</Label>
              <Input
                type="number"
                step="0.01"
                className="mt-1"
                value={paymentAmount}
                onChange={e => setPaymentAmount(Number(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMachinePaymentDialog(false)}>Annuler</Button>
            <Button onClick={handleMachinePayment}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Expense Confirmation */}
      <AlertDialog open={!!deleteExpenseConfirm} onOpenChange={() => setDeleteExpenseConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette dépense ?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteExpenseConfirm?.description}&quot; — {deleteExpenseConfirm ? formatTND(deleteExpenseConfirm.amount) : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExpense} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Revenue Confirmation */}
      <AlertDialog open={!!deleteRevenueConfirm} onOpenChange={() => setDeleteRevenueConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce revenu ?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteRevenueConfirm?.description || 'Revenu'}&quot; — {deleteRevenueConfirm ? formatTND(deleteRevenueConfirm.amount) : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRevenue} className="bg-destructive text-white hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
