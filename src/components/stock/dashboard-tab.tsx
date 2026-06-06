'use client';

import { useEffect, useState } from 'react';
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Spool,
  Package,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

// Format prices from e-commerce DB (stored in TND directly, e.g. 12 = 12 TND)
function formatPrice(tnd: number): string {
  return tnd.toFixed(3) + ' TND';
}

// Format prices from stock management DB (stored in millimes, e.g. 45000 = 45 TND)
function formatTND(millimes: number): string {
  return (millimes / 1000).toFixed(3) + ' TND';
}

interface DashboardData {
  totalRevenue: number;
  orderStatusCounts: Record<string, number>;
  lowStockProducts: Array<{ id: number; name: string; stock: number; img: string }>;
  lowFilamentAlerts: Array<{
    id: number;
    color: string;
    colorHex: string;
    type: string;
    weightRemaining: number;
    weightTotal: number;
    alertThreshold: number;
  }>;
  topSellingProducts: Array<{ id: number; name: string; price: number; img: string; totalSold: number }>;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
}

export function DashboardTab() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/dashboard');
      if (!res.ok) throw new Error('Erreur réseau');
      const json = await res.json();
      setData(json);
    } catch {
      toast.error('Erreur de chargement du tableau de bord');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading || !data) {
    return (
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl bg-slate-800" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-xl bg-slate-800" />
        <Skeleton className="h-40 rounded-xl bg-slate-800" />
      </div>
    );
  }

  const pendingOrders = data.orderStatusCounts['pending'] || 0;
  const maxRevenue = Math.max(...data.monthlyRevenue.map((m) => m.revenue), 1);

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Tableau de bord</h2>
        <button
          onClick={fetchData}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="text-xs text-slate-400">Revenu total</span>
            </div>
            <p className="text-lg font-bold text-emerald-400">{formatPrice(data.totalRevenue)}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <span className="text-xs text-slate-400">En attente</span>
            </div>
            <p className="text-lg font-bold text-amber-400">{pendingOrders} commandes</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                <Package className="w-4 h-4 text-red-400" />
              </div>
              <span className="text-xs text-slate-400">Stock faible</span>
            </div>
            <p className="text-lg font-bold text-red-400">{data.lowStockProducts.length} produits</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Spool className="w-4 h-4 text-purple-400" />
              </div>
              <span className="text-xs text-slate-400">Filament bas</span>
            </div>
            <p className="text-lg font-bold text-purple-400">{data.lowFilamentAlerts.length} bobines</p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Revenue Chart */}
      <Card className="bg-slate-800/80 border-slate-700 text-white">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm font-semibold text-slate-300">Revenu mensuel</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="flex items-end gap-2 h-32">
            {data.monthlyRevenue.map((item) => (
              <div key={item.month} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-slate-400">
                  {item.revenue > 0 ? formatPrice(item.revenue) : '-'}
                </span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-amber-500 to-amber-400 transition-all duration-500"
                  style={{
                    height: `${Math.max((item.revenue / maxRevenue) * 80, 4)}px`,
                    opacity: item.revenue > 0 ? 1 : 0.3,
                  }}
                />
                <span className="text-[9px] text-slate-500">
                  {item.month.split(' ')[0].substring(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Low Stock Alerts */}
      {data.lowStockProducts.length > 0 && (
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <CardTitle className="text-sm font-semibold text-red-400">Alertes stock faible</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-1.5">
                  <span className="text-sm text-slate-300 truncate flex-1">{p.name}</span>
                  <Badge
                    variant={p.stock === 0 ? 'destructive' : 'secondary'}
                    className="ml-2 text-xs"
                  >
                    {p.stock === 0 ? 'Épuisé' : `${p.stock} restants`}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Low Filament Alerts */}
      {data.lowFilamentAlerts.length > 0 && (
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center gap-2">
              <Spool className="w-4 h-4 text-purple-400" />
              <CardTitle className="text-sm font-semibold text-purple-400">Alertes filament</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {data.lowFilamentAlerts.map((f) => (
                <div key={f.id} className="flex items-center gap-2 py-1.5">
                  <div
                    className="w-4 h-4 rounded-full border border-slate-600 shrink-0"
                    style={{ backgroundColor: f.colorHex }}
                  />
                  <span className="text-sm text-slate-300 flex-1 truncate">
                    {f.color} ({f.type})
                  </span>
                  <span className="text-xs text-slate-400">{f.weightRemaining}g</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Selling Products */}
      {data.topSellingProducts.length > 0 && (
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <CardTitle className="text-sm font-semibold text-slate-300">Top ventes</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {data.topSellingProducts.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3 py-1.5">
                  <span className="text-xs font-bold text-slate-500 w-4">{i + 1}</span>
                  <span className="text-sm text-slate-300 flex-1 truncate">{p.name}</span>
                  <span className="text-xs text-slate-400">{p.totalSold} vendus</span>
                  <span className="text-xs font-semibold text-emerald-400">{formatPrice(p.price)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
