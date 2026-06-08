'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Store, Phone, Mail, MapPin, Edit2, Trash2 } from 'lucide-react';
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

interface Supplier {
  id: number;
  name: string;
  type: string;
  contact: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
}

const SUPPLIER_TYPES = [
  { value: 'filament', label: 'Filament' },
  { value: 'packaging', label: 'Emballage' },
  { value: 'gadgets', label: 'Gadgets' },
  { value: 'pieces', label: 'Pièces' },
  { value: 'autre', label: 'Autre' },
];

const TYPE_COLORS: Record<string, string> = {
  filament: 'bg-purple-500/20 text-purple-400',
  packaging: 'bg-teal-500/20 text-teal-400',
  gadgets: 'bg-amber-500/20 text-amber-400',
  pieces: 'bg-cyan-500/20 text-cyan-400',
  autre: 'bg-slate-500/20 text-slate-400',
};

const emptyForm = {
  name: '',
  type: 'filament',
  contact: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};

export function SupplierView() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/suppliers');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSuppliers(data);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleSubmit = async () => {
    if (!form.name || !form.type) {
      toast.error('Nom et type obligatoires');
      return;
    }
    setSubmitting(true);
    try {
      const url = editingId ? `/api/stock/suppliers/${editingId}` : '/api/stock/suppliers';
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
      toast.success(editingId ? 'Fournisseur modifié' : 'Fournisseur ajouté');
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      fetchSuppliers();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce fournisseur ?')) return;
    try {
      const res = await fetch(`/api/stock/suppliers/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Fournisseur supprimé');
      fetchSuppliers();
    } catch {
      toast.error('Erreur de suppression');
    }
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      type: s.type,
      contact: s.contact || '',
      phone: s.phone || '',
      email: s.email || '',
      address: s.address || '',
      notes: s.notes || '',
    });
    setDialogOpen(true);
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
      <div className="flex justify-end">
        <button
          onClick={() => {
            setEditingId(null);
            setForm(emptyForm);
            setDialogOpen(true);
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      <div className="space-y-2">
        {suppliers.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Store className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucun fournisseur</p>
          </div>
        ) : (
          suppliers.map((s) => (
            <Card key={s.id} className="bg-slate-800/80 border-slate-700 text-white">
              <CardContent className="p-3">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">{s.name}</span>
                      <Badge className={`text-[10px] ${TYPE_COLORS[s.type] || TYPE_COLORS.autre}`}>
                        {SUPPLIER_TYPES.find((t) => t.value === s.type)?.label || s.type}
                      </Badge>
                    </div>
                    <div className="space-y-0.5 text-xs text-slate-400">
                      {s.contact && (
                        <p className="truncate">{s.contact}</p>
                      )}
                      {s.phone && (
                        <p className="flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {s.phone}
                        </p>
                      )}
                      {s.email && (
                        <p className="flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3 shrink-0" /> {s.email}
                        </p>
                      )}
                      {s.address && (
                        <p className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" /> {s.address}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-slate-700 transition-colors">
                      <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-md hover:bg-red-500/20 transition-colors">
                      <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-400" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-amber-400">
              {editingId ? 'Modifier le fournisseur' : 'Ajouter un fournisseur'}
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
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Type *</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {SUPPLIER_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value} className="text-slate-200">{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Contact</Label>
              <Input
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Téléphone</Label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Email</Label>
                <Input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  type="email"
                />
              </div>
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Adresse</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-slate-300 text-xs">Notes</Label>
              <Input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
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
