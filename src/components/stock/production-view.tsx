'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Factory, RefreshCw, Printer, CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

interface Product {
  id: number;
  name: string;
}

interface Order {
  id: number;
  customerName: string;
  status?: string;
}

interface ProductionItem {
  id: number;
  productId: number;
  quantity: number;
  priority: string;
  reason: string;
  orderId: number | null;
  status: string;
  notes: string | null;
  createdAt: string;
  productName: string;
  orderInfo: { id: number; customerName: string; status: string } | null;
}

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  urgent: { label: 'Urgent', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  high: { label: 'Élevée', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  normal: { label: 'Normale', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  low: { label: 'Basse', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30' },
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: 'En attente', color: 'bg-amber-500/20 text-amber-400' },
  printing: { label: 'En impression', color: 'bg-blue-500/20 text-blue-400' },
  done: { label: 'Terminé', color: 'bg-emerald-500/20 text-emerald-400' },
  cancelled: { label: 'Annulé', color: 'bg-red-500/20 text-red-400' },
};

const STATUS_TABS = [
  { id: 'all', label: 'Tous' },
  { id: 'pending', label: 'En attente' },
  { id: 'printing', label: 'Impression' },
  { id: 'done', label: 'Terminés' },
];

export function ProductionView() {
  const [queue, setQueue] = useState<ProductionItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState<number | null>(null);
  const [form, setForm] = useState({
    productId: 0,
    quantity: 1,
    priority: 'normal',
    reason: 'stock',
    orderId: null as number | null,
    notes: '',
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [queueRes, prodRes, orderRes] = await Promise.all([
        fetch('/api/stock/production'),
        fetch('/api/products?slim=1'),
        fetch('/api/stock/orders'),
      ]);
      const [queueData, prodData, orderData] = await Promise.all([
        queueRes.json(),
        prodRes.json(),
        orderRes.json(),
      ]);
      setQueue(queueData);
      setProducts(prodData);
      setOrders(orderData);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async () => {
    if (!form.productId) {
      toast.error('Sélectionnez un produit');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/stock/production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success('Ajouté à la file de production');
      setDialogOpen(false);
      setForm({ productId: 0, quantity: 1, priority: 'normal', reason: 'stock', orderId: null, notes: '' });
      fetchData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id: number, newStatus: string) => {
    setUpdating(id);
    try {
      const res = await fetch(`/api/stock/production/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, status: newStatus } : q)));
      toast.success('Statut mis à jour');
    } catch {
      toast.error('Erreur de mise à jour');
    } finally {
      setUpdating(null);
    }
  };

  const filteredQueue = queue.filter(
    (q) => statusFilter === 'all' || q.status === statusFilter
  );

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={fetchData}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-slate-400" />
        </button>
        <button
          onClick={() => setDialogOpen(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      {/* Status Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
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

      {/* Queue Items */}
      <div className="space-y-2">
        {filteredQueue.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Factory className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">File de production vide</p>
          </div>
        ) : (
          filteredQueue.map((item) => {
            const priorityCfg = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG.normal;
            const statusCfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;

            return (
              <Card key={item.id} className="bg-slate-800/80 border-slate-700 text-white">
                <CardContent className="p-3">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm truncate">{item.productName}</span>
                        <Badge className={`text-[10px] ${priorityCfg.color}`}>
                          {priorityCfg.label}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-400 space-y-0.5">
                        <p>
                          ×{item.quantity} · {item.reason === 'commande' ? '📌 Commande' : '📦 Stock'}
                        </p>
                        {item.orderInfo && (
                          <p>Commande #{item.orderInfo.id} - {item.orderInfo.customerName}</p>
                        )}
                        {item.notes && <p className="text-slate-500">{item.notes}</p>}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <Badge className={`text-[10px] ${statusCfg.color}`}>{statusCfg.label}</Badge>
                      <p className="text-[10px] text-slate-500 mt-1">{formatDate(item.createdAt)}</p>
                    </div>
                  </div>

                  {/* Status Actions */}
                  {item.status !== 'done' && item.status !== 'cancelled' && (
                    <div className="flex gap-2 mt-2 pt-2 border-t border-slate-700">
                      {item.status === 'pending' && (
                        <button
                          onClick={() => updateStatus(item.id, 'printing')}
                          disabled={updating === item.id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-xs font-medium transition-colors disabled:opacity-50"
                        >
                          <Printer className="w-3 h-3" />
                          Imprimer
                        </button>
                      )}
                      {item.status === 'printing' && (
                        <button
                          onClick={() => updateStatus(item.id, 'done')}
                          disabled={updating === item.id}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-medium transition-colors disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Terminer
                        </button>
                      )}
                      <button
                        onClick={() => updateStatus(item.id, 'cancelled')}
                        disabled={updating === item.id}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs font-medium transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3 h-3" />
                        Annuler
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add to Queue Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-amber-400">Ajouter à la production</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-300 text-xs">Produit *</Label>
              <Select
                value={form.productId?.toString() || ''}
                onValueChange={(v) => setForm({ ...form, productId: Number(v) })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700 max-h-48">
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id.toString()} className="text-slate-200">
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Quantité</Label>
                <Input
                  type="number"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  min={1}
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Priorité</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                      <SelectItem key={k} value={k} className="text-slate-200">{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Raison</Label>
                <Select value={form.reason} onValueChange={(v) => setForm({ ...form, reason: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="commande" className="text-slate-200">📌 Commande</SelectItem>
                    <SelectItem value="stock" className="text-slate-200">📦 Stock</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Commande (optionnel)</Label>
                <Select
                  value={form.orderId?.toString() || ''}
                  onValueChange={(v) => setForm({ ...form, orderId: Number(v) || null })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue placeholder="Aucune" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700 max-h-48">
                    {orders
                      .filter((o) => o.status === 'pending' || o.status === 'confirmed')
                      .map((o) => (
                        <SelectItem key={o.id} value={o.id.toString()} className="text-slate-200">
                          #{o.id} - {o.customerName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Notes</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
                placeholder="Notes optionnelles"
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
            >
              {submitting ? 'Enregistrement...' : 'Ajouter à la file'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
