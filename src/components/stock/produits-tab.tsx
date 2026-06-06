'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  Plus,
  Minus,
  Package,
  Calculator,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

// E-commerce prices: stored in TND directly (12 = 12 TND)
function formatPrice(tnd: number): string {
  return tnd.toFixed(3) + ' TND';
}

// Stock management prices: stored in millimes (45000 = 45 TND)
function formatTND(millimes: number): string {
  return (millimes / 1000).toFixed(3) + ' TND';
}

interface Product {
  id: number;
  name: string;
  slug: string;
  cat: string;
  price: number;
  originalPrice: number | null;
  img: string;
  badge: string | null;
  stock: number;
}

interface Filament {
  id: number;
  color: string;
  colorHex: string;
  type: string;
  weightTotal: number;
  weightRemaining: number;
  price: number;
}

interface Machine {
  id: number;
  name: string;
  hourlyRate: number;
}

interface ProductCost {
  id: number;
  productId: number;
  productName: string;
  filamentWeight: number;
  filamentId: number | null;
  filamentColor: string | null;
  filamentColorHex: string | null;
  printTime: number;
  machineId: number | null;
  machineName: string | null;
  packagingCost: number;
  gadgetCost: number;
  electricityCost: number;
  marginPercent: number;
  totalCost: number;
  suggestedPrice: number;
  notes: string | null;
}

const GADGET_PRESETS = [
  { label: 'Aimant néodyme', value: 0.5 },
  { label: 'Clicker', value: 0.3 },
  { label: 'Chaîne porte-clé', value: 0.2 },
];

export function ProduitsTab() {
  const [subTab, setSubTab] = useState<'stock' | 'costs'>('stock');
  const [products, setProducts] = useState<Product[]>([]);
  const [productCosts, setProductCosts] = useState<ProductCost[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Cost calculator state
  const [costProductId, setCostProductId] = useState<number | null>(null);
  const [costFilamentWeight, setCostFilamentWeight] = useState(0);
  const [costFilamentId, setCostFilamentId] = useState<number | null>(null);
  const [costPrintTime, setCostPrintTime] = useState(0);
  const [costMachineId, setCostMachineId] = useState<number | null>(null);
  const [costPackaging, setCostPackaging] = useState(0);
  const [costGadget, setCostGadget] = useState(0);
  const [costElectricity, setCostElectricity] = useState(0);
  const [costMargin, setCostMargin] = useState(50);
  const [costNotes, setCostNotes] = useState('');
  const [savingCost, setSavingCost] = useState(false);
  const [showCostForm, setShowCostForm] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, costRes, filRes, machRes] = await Promise.all([
        fetch('/api/products?slim=1'),
        fetch('/api/stock/product-costs'),
        fetch('/api/stock/filaments?active=true'),
        fetch('/api/stock/machines'),
      ]);
      const [prodData, costData, filData, machData] = await Promise.all([
        prodRes.json(),
        costRes.json(),
        filRes.json(),
        machRes.json(),
      ]);
      setProducts(prodData);
      setProductCosts(costData);
      setFilaments(filData);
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

  // Live preview calculations
  const selectedFilament = filaments.find((f) => f.id === costFilamentId);
  const selectedMachine = machines.find((m) => m.id === costMachineId);

  const filamentCostMillimes = selectedFilament && selectedFilament.weightTotal > 0
    ? Math.round((costFilamentWeight / selectedFilament.weightTotal) * selectedFilament.price)
    : 0;
  const machineCostMillimes = selectedMachine
    ? Math.round(costPrintTime * selectedMachine.hourlyRate)
    : 0;
  const packagingCostMillimes = Math.round(costPackaging * 1000);
  const gadgetCostMillimes = Math.round(costGadget * 1000);
  const electricityCostMillimes = Math.round(costElectricity * 1000);

  const totalCostMillimes = filamentCostMillimes + machineCostMillimes + packagingCostMillimes + gadgetCostMillimes + electricityCostMillimes;
  const suggestedPriceMillimes = Math.round(totalCostMillimes * (1 + costMargin / 100));

  const updateStock = async (productId: number, newStock: number) => {
    try {
      const res = await fetch(`/api/stock/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stock: newStock }),
      });
      if (!res.ok) throw new Error();
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: newStock } : p))
      );
      toast.success('Stock mis à jour');
    } catch {
      toast.error('Erreur de mise à jour du stock');
    }
  };

  const saveProductCost = async () => {
    if (!costProductId) {
      toast.error('Sélectionnez un produit');
      return;
    }
    setSavingCost(true);
    try {
      const res = await fetch('/api/stock/product-costs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: costProductId,
          filamentWeight: costFilamentWeight,
          filamentId: costFilamentId || null,
          printTime: costPrintTime,
          machineId: costMachineId || null,
          packagingCost: costPackaging,
          gadgetCost: costGadget,
          electricityCost: costElectricity,
          marginPercent: costMargin,
          notes: costNotes || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur');
      }
      toast.success('Coût enregistré');
      setShowCostForm(false);
      resetCostForm();
      fetchData();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setSavingCost(false);
    }
  };

  const resetCostForm = () => {
    setCostProductId(null);
    setCostFilamentWeight(0);
    setCostFilamentId(null);
    setCostPrintTime(0);
    setCostMachineId(null);
    setCostPackaging(0);
    setCostGadget(0);
    setCostElectricity(0);
    setCostMargin(50);
    setCostNotes('');
  };

  const filteredProducts = products.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    if (stockFilter === 'low') return matchSearch && p.stock > 0 && p.stock < 3;
    if (stockFilter === 'out') return matchSearch && p.stock === 0;
    return matchSearch;
  });

  if (loading) {
    return (
      <div className="p-4 space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-lg bg-slate-800" />
          <Skeleton className="h-9 w-20 rounded-lg bg-slate-800" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-20 rounded-xl bg-slate-800" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Sub-tabs */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setSubTab('stock')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            subTab === 'stock'
              ? 'bg-amber-500 text-slate-900'
              : 'bg-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          Stock
        </button>
        <button
          onClick={() => setSubTab('costs')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            subTab === 'costs'
              ? 'bg-amber-500 text-slate-900'
              : 'bg-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <Calculator className="w-4 h-4" />
          Coûts
        </button>
      </div>

      {subTab === 'stock' && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Produits</h2>
            <button
              onClick={fetchData}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
            />
          </div>

          {/* Stock Filter */}
          <div className="flex gap-2">
            {[
              { id: 'all' as const, label: 'Tous' },
              { id: 'low' as const, label: '🟠 Faible' },
              { id: 'out' as const, label: '🔴 Épuisé' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStockFilter(f.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  stockFilter === f.id
                    ? 'bg-slate-700 text-white'
                    : 'bg-slate-800/50 text-slate-500'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Product List */}
          <div className="space-y-2">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">Aucun produit trouvé</p>
              </div>
            ) : (
              filteredProducts.map((p) => (
                <Card key={p.id} className="bg-slate-800/80 border-slate-700 text-white">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      {/* Product Image */}
                      <div className="w-12 h-12 rounded-lg bg-slate-700 shrink-0 overflow-hidden">
                        {p.img && (
                          <img
                            src={p.img}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{p.name}</p>
                        <p className="text-xs text-slate-400">{formatPrice(p.price)}</p>
                      </div>

                      {/* Stock Controls */}
                      <div className="flex items-center gap-2">
                        {p.stock === 0 ? (
                          <Badge variant="destructive" className="text-xs">Épuisé</Badge>
                        ) : p.stock < 3 ? (
                          <Badge className="text-xs bg-orange-500/20 text-orange-400 border-orange-500/30">
                            {p.stock}
                          </Badge>
                        ) : (
                          <Badge className="text-xs bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                            {p.stock}
                          </Badge>
                        )}
                        <button
                          onClick={() => updateStock(p.id, p.stock - 1)}
                          className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-700 hover:bg-slate-600 transition-colors"
                          disabled={p.stock <= 0}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => updateStock(p.id, p.stock + 1)}
                          className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-700 hover:bg-slate-600 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </>
      )}

      {subTab === 'costs' && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Coûts</h2>
            <button
              onClick={() => {
                resetCostForm();
                setShowCostForm(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-sm transition-colors"
            >
              <Calculator className="w-4 h-4" />
              Calculer
            </button>
          </div>

          {/* Cost Calculator Form */}
          {showCostForm && (
            <Card className="bg-slate-800/80 border-amber-500/30 text-white">
              <CardContent className="p-4 space-y-4">
                <h3 className="font-semibold text-amber-400 flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  Calculateur de coûts
                </h3>

                {/* Product Select */}
                <div>
                  <Label className="text-slate-300 text-xs">Produit *</Label>
                  <Select
                    value={costProductId?.toString() || ''}
                    onValueChange={(v) => setCostProductId(Number(v))}
                  >
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-1 w-full">
                      <SelectValue placeholder="Sélectionner un produit" />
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

                {/* Filament */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-slate-300 text-xs">Poids filament (g)</Label>
                    <Input
                      type="number"
                      value={costFilamentWeight}
                      onChange={(e) => setCostFilamentWeight(Number(e.target.value))}
                      className="bg-slate-700 border-slate-600 text-white mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs">Bobine</Label>
                    <Select
                      value={costFilamentId?.toString() || ''}
                      onValueChange={(v) => setCostFilamentId(Number(v) || null)}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-1 w-full">
                        <SelectValue placeholder="Choisir" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700 max-h-48">
                        {filaments.map((f) => (
                          <SelectItem key={f.id} value={f.id.toString()} className="text-slate-200">
                            <span className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block"
                                style={{ backgroundColor: f.colorHex }}
                              />
                              {f.color} ({f.type})
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Print Time & Machine */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-slate-300 text-xs">Temps impression (h)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={costPrintTime}
                      onChange={(e) => setCostPrintTime(Number(e.target.value))}
                      className="bg-slate-700 border-slate-600 text-white mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs">Machine</Label>
                    <Select
                      value={costMachineId?.toString() || ''}
                      onValueChange={(v) => setCostMachineId(Number(v) || null)}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-1 w-full">
                        <SelectValue placeholder="Choisir" />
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
                </div>

                {/* Costs */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-slate-300 text-xs">Emballage (TND)</Label>
                    <Input
                      type="number"
                      step="0.001"
                      value={costPackaging}
                      onChange={(e) => setCostPackaging(Number(e.target.value))}
                      className="bg-slate-700 border-slate-600 text-white mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs">Gadget (TND)</Label>
                    <Input
                      type="number"
                      step="0.001"
                      value={costGadget}
                      onChange={(e) => setCostGadget(Number(e.target.value))}
                      className="bg-slate-700 border-slate-600 text-white mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs">Électricité (TND)</Label>
                    <Input
                      type="number"
                      step="0.001"
                      value={costElectricity}
                      onChange={(e) => setCostElectricity(Number(e.target.value))}
                      className="bg-slate-700 border-slate-600 text-white mt-1"
                    />
                  </div>
                </div>

                {/* Gadget Presets */}
                <div>
                  <Label className="text-slate-300 text-xs">Presets gadget</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {GADGET_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => setCostGadget((prev) => Number((prev + preset.value).toFixed(3)))}
                        className="px-2.5 py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-xs text-slate-300 transition-colors"
                      >
                        + {preset.label} ({preset.value.toFixed(3)} TND)
                      </button>
                    ))}
                  </div>
                </div>

                {/* Margin Slider */}
                <div>
                  <Label className="text-slate-300 text-xs">Marge: {costMargin}%</Label>
                  <Slider
                    value={[costMargin]}
                    onValueChange={(v) => setCostMargin(v[0])}
                    min={0}
                    max={200}
                    step={5}
                    className="mt-2"
                  />
                </div>

                {/* Live Preview */}
                <div className="bg-slate-900/80 rounded-lg p-3 space-y-2 border border-slate-700">
                  <h4 className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />
                    Aperçu en direct
                  </h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    <span className="text-slate-400">Coût filament:</span>
                    <span className="text-slate-300 text-right">{formatTND(filamentCostMillimes)}</span>
                    <span className="text-slate-400">Coût machine:</span>
                    <span className="text-slate-300 text-right">{formatTND(machineCostMillimes)}</span>
                    <span className="text-slate-400">Emballage:</span>
                    <span className="text-slate-300 text-right">{formatTND(packagingCostMillimes)}</span>
                    <span className="text-slate-400">Gadget:</span>
                    <span className="text-slate-300 text-right">{formatTND(gadgetCostMillimes)}</span>
                    <span className="text-slate-400">Électricité:</span>
                    <span className="text-slate-300 text-right">{formatTND(electricityCostMillimes)}</span>
                    <div className="col-span-2 border-t border-slate-700 my-1" />
                    <span className="text-slate-300 font-semibold">Coût total:</span>
                    <span className="text-white font-bold text-right">{formatTND(totalCostMillimes)}</span>
                    <span className="text-slate-300 font-semibold">Prix suggéré:</span>
                    <span className="text-emerald-400 font-bold text-right">{formatTND(suggestedPriceMillimes)}</span>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <Label className="text-slate-300 text-xs">Notes</Label>
                  <Input
                    value={costNotes}
                    onChange={(e) => setCostNotes(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white mt-1"
                    placeholder="Notes optionnelles"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    onClick={() => {
                      setShowCostForm(false);
                      resetCostForm();
                    }}
                    variant="outline"
                    className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                  >
                    Annuler
                  </Button>
                  <Button
                    onClick={saveProductCost}
                    disabled={savingCost}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
                  >
                    <Save className="w-4 h-4 mr-1.5" />
                    {savingCost ? 'Enregistrement...' : 'Enregistrer'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Existing Product Costs */}
          <div className="space-y-2">
            {productCosts.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Calculator className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Aucun coût calculé</p>
              </div>
            ) : (
              productCosts.map((pc) => (
                <Card key={pc.id} className="bg-slate-800/80 border-slate-700 text-white">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{pc.productName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {pc.filamentColor && (
                            <span className="text-xs text-slate-400">
                              🧵 {pc.filamentColor} ({pc.filamentWeight}g)
                            </span>
                          )}
                          {pc.machineName && (
                            <span className="text-xs text-slate-400">
                              🖨️ {pc.machineName} ({pc.printTime}h)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <p className="text-xs text-slate-400">Coût: {formatTND(pc.totalCost)}</p>
                        <p className="text-sm font-bold text-emerald-400">
                          {formatTND(pc.suggestedPrice)}
                        </p>
                        <p className="text-[10px] text-slate-500">Marge: {pc.marginPercent}%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
