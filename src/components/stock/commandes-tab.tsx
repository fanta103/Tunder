'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  RefreshCw,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Phone,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Package,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

// E-commerce prices are stored in TND directly (12 = 12 TND)
function formatPrice(tnd: number): string {
  return tnd.toFixed(3) + ' TND';
}

interface OrderItem {
  productId?: number;
  id?: number;
  name?: string;
  quantity?: number;
  price?: number;
  color?: string;
}

interface Order {
  id: number;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  customerZone: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: 'En attente', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', icon: Clock },
  confirmed: { label: 'Confirmée', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: CheckCircle2 },
  shipped: { label: 'Expédiée', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', icon: Truck },
  delivered: { label: 'Livrée', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', icon: CheckCircle2 },
  cancelled: { label: 'Annulée', color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: XCircle },
};

const STATUS_TABS = [
  { id: 'all', label: 'Toutes' },
  { id: 'pending', label: 'En attente' },
  { id: 'confirmed', label: 'Confirmées' },
  { id: 'shipped', label: 'Expédiées' },
  { id: 'delivered', label: 'Livrées' },
  { id: 'cancelled', label: 'Annulées' },
];

const NEXT_STATUS: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'shipped',
  shipped: 'delivered',
};

export function CommandesTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/orders');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrders(data);
    } catch {
      toast.error('Erreur de chargement des commandes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    setUpdating(orderId);
    try {
      // Get admin token from localStorage — NEVER use NEXT_PUBLIC_ env vars for secrets
      const adminToken = typeof window !== 'undefined' ? localStorage.getItem('thunder3d-admin-token') : null;
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      toast.success(`Commande #${orderId} → ${STATUS_CONFIG[newStatus]?.label || newStatus}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur de mise à jour');
    } finally {
      setUpdating(null);
    }
  };

  const filteredOrders = orders.filter(
    (o) => statusFilter === 'all' || o.status === statusFilter
  );

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-10 rounded-lg bg-slate-800" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Commandes</h2>
        <button
          onClick={fetchOrders}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              statusFilter === tab.id
                ? 'bg-amber-500 text-slate-900'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Order Cards */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucune commande trouvée</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const StatusIcon = statusCfg.icon;
            const isExpanded = expandedId === order.id;
            const nextStatus = NEXT_STATUS[order.status];

            return (
              <Card key={order.id} className="bg-slate-800/80 border-slate-700 text-white overflow-hidden">
                <CardContent className="p-4">
                  {/* Order Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">#{order.id}</span>
                        <Badge className={`text-[10px] ${statusCfg.color}`}>
                          <StatusIcon className="w-3 h-3 mr-0.5" />
                          {statusCfg.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-300 mt-1">{order.customerName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-amber-400">{formatPrice(order.total)}</p>
                      <p className="text-[10px] text-slate-500">{formatDate(order.createdAt)}</p>
                    </div>
                  </div>

                  {/* Quick Info */}
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {order.customerPhone}
                    </span>
                    <span>{order.customerZone}</span>
                  </div>

                  {/* Expand/Collapse */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    className="w-full flex items-center justify-center gap-1 mt-2 py-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {isExpanded ? (
                      <>
                        Moins <ChevronUp className="w-3 h-3" />
                      </>
                    ) : (
                      <>
                        Détails <ChevronDown className="w-3 h-3" />
                      </>
                    )}
                  </button>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-slate-700 space-y-2">
                      {/* Items */}
                      {Array.isArray(order.items) && order.items.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs text-slate-400 font-medium">Articles:</p>
                          {order.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs bg-slate-900/50 rounded-md px-2.5 py-1.5"
                            >
                              <span className="text-slate-300 truncate flex-1">
                                {item.name || `Produit #${item.productId || item.id || idx}`}
                                {item.color ? ` (${item.color})` : ''}
                              </span>
                              <span className="text-slate-400 ml-2">
                                ×{item.quantity || 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Totals */}
                      <div className="text-xs space-y-1 bg-slate-900/50 rounded-md px-2.5 py-2">
                        <div className="flex justify-between text-slate-400">
                          <span>Sous-total</span>
                          <span>{formatPrice(order.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>Livraison</span>
                          <span>{formatPrice(order.deliveryFee)}</span>
                        </div>
                        <div className="flex justify-between text-white font-semibold border-t border-slate-700 pt-1">
                          <span>Total</span>
                          <span>{formatPrice(order.total)}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-2 pt-1">
                        {nextStatus && (
                          <button
                            onClick={() => updateOrderStatus(order.id, nextStatus)}
                            disabled={updating === order.id}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-xs transition-colors disabled:opacity-50"
                          >
                            {updating === order.id ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                {nextStatus === 'confirmed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {nextStatus === 'shipped' && <Truck className="w-3.5 h-3.5" />}
                                {nextStatus === 'delivered' && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {STATUS_CONFIG[nextStatus]?.label}
                              </>
                            )}
                          </button>
                        )}
                        {order.status !== 'cancelled' && order.status !== 'delivered' && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'cancelled')}
                            disabled={updating === order.id}
                            className="px-3 py-2.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5 inline mr-1" />
                            Annuler
                          </button>
                        )}
                        <a
                          href={`https://wa.me/216${order.customerPhone.replace(/\s/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-medium transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 inline mr-1" />
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
