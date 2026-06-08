'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

interface Transaction {
  id: number;
  type: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  orderId: number | null;
}

const TRANSACTION_TYPES = [
  { value: 'income', label: 'Revenu' },
  { value: 'expense', label: 'Dépense' },
];

const INCOME_CATEGORIES = [
  { value: 'vente', label: 'Vente' },
  { value: 'autre', label: 'Autre revenu' },
];

const EXPENSE_CATEGORIES = [
  { value: 'filament', label: 'Filament' },
  { value: 'electricite', label: 'Électricité' },
  { value: 'packaging', label: 'Emballage' },
  { value: 'gadget', label: 'Gadget' },
  { value: 'machine', label: 'Machine' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'livraison', label: 'Livraison' },
  { value: 'autre', label: 'Autre dépense' },
];

const CATEGORY_LABELS: Record<string, string> = {
  vente: 'Vente',
  filament: 'Filament',
  electricite: 'Électricité',
  packaging: 'Emballage',
  gadget: 'Gadget',
  machine: 'Machine',
  maintenance: 'Maintenance',
  livraison: 'Livraison',
  autre: 'Autre',
};

export function FinanceView() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: 'income',
    category: 'vente',
    amount: 0,
    description: '',
  });

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stock/transactions');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setTransactions(data);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Calculate summaries
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  // Monthly data for chart (last 6 months)
  const now = new Date();
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const monthKey = monthStart.toLocaleString('fr-FR', { month: 'short' });

    const monthIncome = transactions
      .filter((t) => {
        const d = new Date(t.date);
        return t.type === 'income' && d >= monthStart && d <= monthEnd;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    const monthExpense = transactions
      .filter((t) => {
        const d = new Date(t.date);
        return t.type === 'expense' && d >= monthStart && d <= monthEnd;
      })
      .reduce((sum, t) => sum + t.amount, 0);

    return { month: monthKey, income: monthIncome, expense: monthExpense };
  }).reverse();

  const maxAmount = Math.max(...monthlyData.flatMap((m) => [m.income, m.expense]), 1);

  const handleSubmit = async () => {
    if (!form.description || form.amount <= 0) {
      toast.error('Description et montant obligatoires');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/stock/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success('Transaction ajoutée');
      setDialogOpen(false);
      setForm({ type: 'income', category: 'vente', amount: 0, description: '' });
      fetchTransactions();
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl bg-slate-800" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-xl bg-slate-800" />
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-3 text-center">
            <ArrowUpRight className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <p className="text-[10px] text-slate-400">Revenus</p>
            <p className="text-sm font-bold text-emerald-400">{formatTND(totalIncome)}</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-3 text-center">
            <ArrowDownRight className="w-4 h-4 text-red-400 mx-auto mb-1" />
            <p className="text-[10px] text-slate-400">Dépenses</p>
            <p className="text-sm font-bold text-red-400">{formatTND(totalExpenses)}</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/80 border-slate-700 text-white">
          <CardContent className="p-3 text-center">
            <DollarSign className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-[10px] text-slate-400">Bénéfice</p>
            <p className={`text-sm font-bold ${netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {formatTND(netProfit)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Bar Chart */}
      <Card className="bg-slate-800/80 border-slate-700 text-white">
        <CardHeader className="pb-2 pt-3 px-4">
          <CardTitle className="text-xs font-semibold text-slate-400">6 derniers mois</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <div className="flex items-end gap-1.5 h-28">
            {monthlyData.map((item) => (
              <div key={item.month} className="flex-1 flex flex-col items-center gap-1">
                <div className="flex gap-0.5 items-end w-full h-20">
                  <div
                    className="flex-1 rounded-t-sm bg-emerald-500/80 transition-all"
                    style={{ height: `${Math.max((item.income / maxAmount) * 100, 2)}%` }}
                  />
                  <div
                    className="flex-1 rounded-t-sm bg-red-500/60 transition-all"
                    style={{ height: `${Math.max((item.expense / maxAmount) * 100, 2)}%` }}
                  />
                </div>
                <span className="text-[9px] text-slate-500">{item.month}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-4 mt-2 text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-emerald-500/80" /> Revenus
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-red-500/60" /> Dépenses
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Add Transaction Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setDialogOpen(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Transaction
        </button>
      </div>

      {/* Transaction List */}
      <div className="space-y-2">
        {transactions.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <DollarSign className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Aucune transaction</p>
          </div>
        ) : (
          transactions.map((t) => (
            <Card key={t.id} className="bg-slate-800/80 border-slate-700 text-white">
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        t.type === 'income' ? 'bg-emerald-500/20' : 'bg-red-500/20'
                      }`}
                    >
                      {t.type === 'income' ? (
                        <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{t.description}</p>
                      <p className="text-[10px] text-slate-500">
                        {CATEGORY_LABELS[t.category] || t.category} · {formatDate(t.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold shrink-0 ml-3 ${
                      t.type === 'income' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '-'}{formatTND(t.amount)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Transaction Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-amber-400">Ajouter une transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300 text-xs">Type</Label>
                <Select value={form.type} onValueChange={(v) => {
                  setForm({
                    ...form,
                    type: v,
                    category: v === 'income' ? 'vente' : 'filament',
                  });
                }}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {TRANSACTION_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value} className="text-slate-200">{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300 text-xs">Catégorie</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    {(form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-slate-200">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Montant (TND)</Label>
              <Input
                type="number"
                step="0.001"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
              />
            </div>

            <div>
              <Label className="text-slate-300 text-xs">Description *</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="bg-slate-800 border-slate-700 text-white mt-1"
                placeholder="Description de la transaction"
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
