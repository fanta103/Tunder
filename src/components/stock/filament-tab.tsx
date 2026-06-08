'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Spool,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

function formatTND(millimes: number): string {
  return (millimes / 1000).toFixed(3) + ' TND';
}

interface Filament {
  id: number;
  color: string;
  colorHex: string;
  type: string;
  brand: string;
  weightTotal: number;
  weightRemaining: number;
  price: number;
  supplier: string | null;
  purchaseDate: string;
  alertThreshold: number;
  isActive: boolean;
}

const FILAMENT_TYPES = ['PLA', 'PETG', 'TPU', 'ABS', 'ASA', 'Autre'];

const emptyForm = {
  color: '',
  colorHex: '#FFFFFF',
  type: 'PLA',
  brand: '',
  weightTotal: 1000,
  weightRemaining: 1000,
  price: 0,
  supplier: '',
  alertThreshold: 100,
};

export function FilamentTab() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchFilaments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/filaments');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setFilaments(data);
    } catch {
      toast.error('Erreur de chargement des filaments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFilaments();
  }, [fetchFilaments]);

  const filtered = filaments.filter((f) => {
    const matchSearch =
      f.color.toLowerCase().includes(search.toLowerCase()) ||
      f.brand.toLowerCase().includes(search.toLowerCase()) ||
      f.type.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || f.type === typeFilter;
    return matchSearch && matchType;
  });

  const handleSubmit = async () => {
    if (!form.color || !form.type) {
      toast.error('Couleur et type sont obligatoires');
      return;
    }
    setSubmitting(true);
    try {
      const url = editingId ? `/api/stock/filaments/${editingId}` : '/api/stock/filaments';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          color: form.color,
          colorHex: form.colorHex,
          type: form.type,
          brand: form.brand,
          weightTotal: form.weightTotal,
          weightRemaining: form.weightRemaining,
          price: form.price,
          supplier: form.supplier || null,
          alertThreshold: form.alertThreshold,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success(editingId ? 'Filament modifié' : 'Filament ajouté');
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      fetchFilaments();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (f: Filament) => {
    setEditingId(f.id);
    setForm({
      color: f.color,
      colorHex: f.colorHex,
      type: f.type,
      brand: f.brand,
      weightTotal: f.weightTotal,
      weightRemaining: f.weightRemaining,
      price: Number((f.price / 1000).toFixed(3)),
      supplier: f.supplier || '',
      alertThreshold: f.alertThreshold,
    });
    setDialogOpen(true);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-10 rounded-lg bg-slate-800" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Filaments</h2>
        <div className="flex gap-2">
          <button
            onClick={fetchFilaments}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter
          </button>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-28 bg-slate-800 border-slate-700 text-white">
            <Filter className="w-3 h-3 mr-1" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700">
            <SelectItem value="all" className="text-slate-200">Tous</SelectItem>
            {FILAMENT_TYPES.map((t) => (
              <SelectItem key={t} value={t} className="text-slate-200">{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Filament Cards */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Spool className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucun filament trouvé</p>
          </div>
        ) : (
          filtered.map((f) => {
            const pct = f.weightTotal > 0 ? (f.weightRemaining / f.weightTotal) * 100 : 0;
            const isLow = f.weightRemaining < f.alertThreshold;
            return (
              <Card key={f.id} className="bg-slate-800/80 border-slate-700 text-white overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Color Swatch */}
                    <div
                      className="w-10 h-10 rounded-lg border border-slate-600 shrink-0 shadow-inner"
                      style={{ backgroundColor: f.colorHex }}
                    />

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm truncate">{f.color}</span>
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-slate-700 text-slate-300"
                        >
                          {f.type}
                        </Badge>
                        {isLow && (
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        )}
                      </div>
                      {f.brand && (
                        <p className="text-xs text-slate-400 mb-2">{f.brand}</p>
                      )}

                      {/* Progress Bar */}
                      <div className="mb-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-400">
                            {f.weightRemaining}g / {f.weightTotal}g
                          </span>
                          <span className={isLow ? 'text-red-400' : 'text-emerald-400'}>
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                        <Progress
                          value={pct}
                          className={`h-2 ${isLow ? '[&>[data-slot=progress-indicator]]:bg-red-400' : '[&>[data-slot=progress-indicator]]:bg-emerald-400'}`}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          {formatTND(f.price)}
                        </span>
                        <button
                          onClick={() => openEdit(f)}
                          className="p-1.5 rounded-md hover:bg-slate-700 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-amber-400">
              {editingId ? 'Modifier le filament' : 'Ajouter un filament'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Couleur *</Label>
                <Input
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  placeholder="Blanc"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Code couleur</Label>
                <div className="flex gap-2 mt-1">
                  <input
                    type="color"
                    value={form.colorHex}
                    onChange={(e) => setForm({ ...form, colorHex: e.target.value })}
                    className="w-10 h-9 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                  <Input
                    value={form.colorHex}
                    onChange={(e) => setForm({ ...form, colorHex: e.target.value })}
                    className="bg-slate-800 border-slate-700 text-white flex-1"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Type *</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {FILAMENT_TYPES.map((t) => (
                      <SelectItem key={t} value={t} className="text-slate-200">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Marque</Label>
                <Input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  placeholder="Polymaker"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Poids total (g)</Label>
                <Input
                  type="number"
                  value={form.weightTotal}
                  onChange={(e) => setForm({ ...form, weightTotal: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Poids restant (g)</Label>
                <Input
                  type="number"
                  value={form.weightRemaining}
                  onChange={(e) => setForm({ ...form, weightRemaining: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Prix (TND)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  placeholder="45"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Seuil alerte (g)</Label>
                <Input
                  type="number"
                  value={form.alertThreshold}
                  onChange={(e) => setForm({ ...form, alertThreshold: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Fournisseur</Label>
              <Input
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
                placeholder="Nom du fournisseur"
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
            >
              {submitting ? 'Enregistrement...' : editingId ? 'Modifier' : 'Ajouter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
