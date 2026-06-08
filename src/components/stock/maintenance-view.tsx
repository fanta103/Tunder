'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, RefreshCw, Wrench } from 'lucide-react';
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
  machineId: number;
  machineName: string;
  type: string;
  description: string;
  cost: number;
  date: string;
}

interface Machine {
  id: number;
  name: string;
}

const MAINTENANCE_TYPES = [
  { value: 'buse', label: 'Buse' },
  { value: 'nettoyage', label: 'Nettoyage' },
  { value: 'calibration', label: 'Calibration' },
  { value: 'plateau', label: 'Plateau' },
  { value: 'autre', label: 'Autre' },
];

const TYPE_COLORS: Record<string, string> = {
  buse: 'bg-orange-500/20 text-orange-400',
  nettoyage: 'bg-cyan-500/20 text-cyan-400',
  calibration: 'bg-blue-500/20 text-blue-400',
  plateau: 'bg-purple-500/20 text-purple-400',
  autre: 'bg-slate-500/20 text-slate-400',
};

export function MaintenanceView() {
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    machineId: 0,
    type: 'buse',
    description: '',
    cost: 0,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [maintRes, machRes] = await Promise.all([
        fetch('/api/stock/maintenances'),
        fetch('/api/stock/machines'),
      ]);
      const [maintData, machData] = await Promise.all([maintRes.json(), machRes.json()]);
      setMaintenances(maintData);
      setMachines(machData);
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
    if (!form.machineId || !form.description) {
      toast.error('Machine et description obligatoires');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/stock/maintenances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success('Maintenance ajoutée');
      setDialogOpen(false);
      setForm({ machineId: 0, type: 'buse', description: '', cost: 0 });
      fetchData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setDialogOpen(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      <div className="space-y-2">
        {maintenances.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Wrench className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucune maintenance</p>
          </div>
        ) : (
          maintenances.map((m) => (
            <Card key={m.id} className="bg-slate-800/80 border-slate-700 text-white">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Badge className={`text-[10px] shrink-0 ${TYPE_COLORS[m.type] || TYPE_COLORS.autre}`}>
                      {MAINTENANCE_TYPES.find((t) => t.value === m.type)?.label || m.type}
                    </Badge>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{m.machineName}</p>
                      <p className="text-xs text-slate-400 truncate">{m.description}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-sm font-semibold">{formatTND(m.cost)}</p>
                    <p className="text-[10px] text-slate-500">{formatDate(m.date)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-amber-400">Ajouter une maintenance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-300 text-xs">Machine *</Label>
              <Select
                value={form.machineId?.toString() || ''}
                onValueChange={(v) => setForm({ ...form, machineId: Number(v) })}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                  <SelectValue placeholder="Sélectionner" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {machines.map((m) => (
                    <SelectItem key={m.id} value={m.id.toString()} className="text-slate-200">
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Type *</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {MAINTENANCE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value} className="text-slate-200">{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Description *</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
                placeholder="Changement de buse 0.4mm"
              />
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Coût (TND)</Label>
              <Input
                type="number"
                step="0.001"
                value={form.cost}
                onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
              />
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
            >
              {submitting ? 'Enregistrement...' : 'Ajouter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
