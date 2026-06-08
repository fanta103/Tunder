'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCw, Printer, Edit2, ChevronDown, ChevronUp, Wrench } from 'lucide-react';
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

function formatTND(millimes: number): string {
  return (millimes / 1000).toFixed(3) + ' TND';
}

interface Maintenance {
  id: number;
  type: string;
  description: string;
  cost: number;
  date: string;
}

interface Machine {
  id: number;
  name: string;
  model: string;
  purchaseDate: string;
  purchasePrice: number;
  totalHours: number;
  hourlyRate: number;
  status: string;
  maintenanceNotes: string | null;
  maintenanceCount: number;
  maintenances?: Maintenance[];
}

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active', color: 'bg-emerald-500/20 text-emerald-400' },
  { value: 'maintenance', label: 'En maintenance', color: 'bg-amber-500/20 text-amber-400' },
  { value: 'inactive', label: 'Inactive', color: 'bg-red-500/20 text-red-400' },
];

const emptyForm = {
  name: '',
  model: '',
  purchasePrice: 0,
  totalHours: 0,
  hourlyRate: 0.4,
  status: 'active' as string,
  maintenanceNotes: '',
};

export function MachineView() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchMachines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/machines');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMachines(data);
    } catch {
      toast.error('Erreur de chargement des machines');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMachines();
  }, [fetchMachines]);

  const fetchMachineDetail = async (id: number) => {
    try {
      const res = await fetch(`/api/stock/machines/${id}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMachines((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
    } catch {
      toast.error('Erreur de chargement');
    }
  };

  const handleSubmit = async () => {
    if (!form.name) {
      toast.error('Le nom est obligatoire');
      return;
    }
    setSubmitting(true);
    try {
      const url = editingId ? `/api/stock/machines/${editingId}` : '/api/stock/machines';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success(editingId ? 'Machine modifiée' : 'Machine ajoutée');
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      fetchMachines();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (m: Machine) => {
    setEditingId(m.id);
    setForm({
      name: m.name,
      model: m.model,
      purchasePrice: Number((m.purchasePrice / 1000).toFixed(3)),
      totalHours: m.totalHours,
      hourlyRate: Number((m.hourlyRate / 1000).toFixed(3)),
      status: m.status,
      maintenanceNotes: m.maintenanceNotes || '',
    });
    setDialogOpen(true);
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const toggleExpand = (id: number) => {
    if (expandedId === id) {
      setExpandedId(null);
    } else {
      setExpandedId(id);
      const machine = machines.find((m) => m.id === id);
      if (machine && !machine.maintenances) {
        fetchMachineDetail(id);
      }
    }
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
      {/* Add Button */}
      <div className="flex justify-end">
        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      {/* Machine Cards */}
      <div className="space-y-3">
        {machines.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Printer className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucune machine</p>
          </div>
        ) : (
          machines.map((m) => {
            const statusCfg = STATUS_OPTIONS.find((s) => s.value === m.status) || STATUS_OPTIONS[0];
            const isExpanded = expandedId === m.id;

            return (
              <Card key={m.id} className="bg-slate-800/80 border-slate-700 text-white">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                        <Printer className="w-5 h-5 text-cyan-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{m.name}</p>
                        {m.model && <p className="text-xs text-slate-400">{m.model}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`text-[10px] ${statusCfg.color}`}>{statusCfg.label}</Badge>
                      <button onClick={() => openEdit(m)} className="p-1.5 rounded-md hover:bg-slate-700 transition-colors">
                        <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                    <div className="bg-slate-900/50 rounded-md px-2 py-1.5">
                      <span className="text-slate-500">Prix</span>
                      <p className="text-slate-300 font-medium">{formatTND(m.purchasePrice)}</p>
                    </div>
                    <div className="bg-slate-900/50 rounded-md px-2 py-1.5">
                      <span className="text-slate-500">Taux/h</span>
                      <p className="text-slate-300 font-medium">{formatTND(m.hourlyRate)}</p>
                    </div>
                    <div className="bg-slate-900/50 rounded-md px-2 py-1.5">
                      <span className="text-slate-500">Heures</span>
                      <p className="text-slate-300 font-medium">{m.totalHours}h</p>
                    </div>
                  </div>

                  {/* Expand for maintenance history */}
                  <button
                    onClick={() => toggleExpand(m.id)}
                    className="w-full flex items-center justify-center gap-1 mt-2 py-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <Wrench className="w-3 h-3" />
                    {m.maintenanceCount} maintenance{m.maintenanceCount !== 1 ? 's' : ''}
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>

                  {isExpanded && m.maintenances && (
                    <div className="mt-2 pt-2 border-t border-slate-700 space-y-1.5 max-h-40 overflow-y-auto">
                      {m.maintenances.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-2">Aucune maintenance</p>
                      ) : (
                        m.maintenances.map((maint) => (
                          <div key={maint.id} className="flex items-center justify-between bg-slate-900/50 rounded-md px-2.5 py-1.5 text-xs">
                            <div>
                              <span className="text-slate-300">{maint.type}</span>
                              <span className="text-slate-500 ml-1.5">- {maint.description}</span>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <span className="text-slate-400">{formatTND(maint.cost)}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-amber-400">
              {editingId ? 'Modifier la machine' : 'Ajouter une machine'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Nom *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  placeholder="Ender 3 V2"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Modèle</Label>
                <Input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  placeholder="Creality"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Prix d'achat (TND)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Taux horaire (TND/h)</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={form.hourlyRate}
                  onChange={(e) => setForm({ ...form, hourlyRate: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Heures totales</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={form.totalHours}
                  onChange={(e) => setForm({ ...form, totalHours: Number(e.target.value) })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Statut</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value} className="text-slate-200">{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Notes de maintenance</Label>
              <Input
                value={form.maintenanceNotes}
                onChange={(e) => setForm({ ...form, maintenanceNotes: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
                placeholder="Prochaine maintenance..."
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
