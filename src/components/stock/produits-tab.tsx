'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  Plus,
  Minus,
  Package,
  Calculator,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
  Trash2,
  FileBox,
  Palette,
  X,
  ChevronDown,
  ChevronUp,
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

interface PrintFilamentUI {
  filamentId: number | null;
  weight: number;
  amsSlot: number | null;
  filamentColor?: string;
  filamentColorHex?: string;
  filamentType?: string;
}

interface PrintJobUI {
  name: string;
  printTime: number;
  machineId: number | null;
  source3mf: string | null;
  filaments: PrintFilamentUI[];
  expanded: boolean;
}

interface ProductCostUI {
  id: number;
  productId: number;
  productName: string;
  productPrice: number;
  packagingCost: number;
  gadgetCost: number;
  electricityCost: number;
  marginPercent: number;
  totalCost: number;
  suggestedPrice: number;
  notes: string | null;
  printJobs: {
    id: number;
    name: string;
    printTime: number;
    machineId: number | null;
    machineName: string | null;
    source3mf: string | null;
    filaments: {
      id: number;
      filamentId: number | null;
      weight: number;
      amsSlot: number | null;
      filamentColor: string | null;
      filamentColorHex: string | null;
      filamentType: string | null;
    }[];
  }[];
}

const GADGET_PRESETS = [
  { label: 'Aimant néodyme', value: 0.5 },
  { label: 'Clicker', value: 0.3 },
  { label: 'Chaîne porte-clé', value: 0.2 },
];

export function ProduitsTab() {
  const [subTab, setSubTab] = useState<'stock' | 'costs'>('stock');
  const [products, setProducts] = useState<Product[]>([]);
  const [productCosts, setProductCosts] = useState<ProductCostUI[]>([]);
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Cost calculator state
  const [costProductId, setCostProductId] = useState<number | null>(null);
  const [costPrintJobs, setCostPrintJobs] = useState<PrintJobUI[]>([
    { name: 'Pièce 1', printTime: 0, machineId: null, source3mf: null, filaments: [{ filamentId: null, weight: 0, amsSlot: null }], expanded: true },
  ]);
  const [costPackaging, setCostPackaging] = useState(0);
  const [costGadget, setCostGadget] = useState(0);
  const [costElectricity, setCostElectricity] = useState(0);
  const [costMargin, setCostMargin] = useState(50);
  const [costNotes, setCostNotes] = useState('');
  const [savingCost, setSavingCost] = useState(false);
  const [showCostForm, setShowCostForm] = useState(false);
  const [parsing3mf, setParsing3mf] = useState(false);
  const [importingJobIndex, setImportingJobIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

      // Auto-select machine if only one exists
      if (machData.length === 1) {
        const singleMachineId = machData[0].id;
        setCostPrintJobs((prev) =>
          prev.map((job) =>
            job.machineId === null ? { ...job, machineId: singleMachineId } : job
          )
        );
      }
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
  const calculateTotals = () => {
    let totalFilamentCost = 0;
    let totalMachineCost = 0;

    for (const job of costPrintJobs) {
      // Machine cost
      const machine = machines.find((m) => m.id === job.machineId);
      if (machine) {
        totalMachineCost += Math.round(job.printTime * machine.hourlyRate);
      }

      // Filament costs
      for (const pf of job.filaments) {
        const filament = filaments.find((f) => f.id === pf.filamentId);
        if (filament && filament.weightTotal > 0) {
          totalFilamentCost += Math.round((pf.weight / filament.weightTotal) * filament.price);
        }
      }
    }

    const packagingCostMillimes = Math.round(costPackaging * 1000);
    const gadgetCostMillimes = Math.round(costGadget * 1000);
    const electricityCostMillimes = Math.round(costElectricity * 1000);
    const totalCostMillimes = totalFilamentCost + totalMachineCost + packagingCostMillimes + gadgetCostMillimes + electricityCostMillimes;
    const suggestedPriceMillimes = Math.round(totalCostMillimes * (1 + costMargin / 100));

    return {
      totalFilamentCost,
      totalMachineCost,
      packagingCostMillimes,
      gadgetCostMillimes,
      electricityCostMillimes,
      totalCostMillimes,
      suggestedPriceMillimes,
    };
  };

  const totals = calculateTotals();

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

  // .3MF file import handler
  const handle3mfImport = async (file: File, jobIndex: number) => {
    setParsing3mf(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/stock/parse-3mf', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Erreur d\'analyse');
      }

      const data = await res.json();

      // Update the print job with extracted data
      const newFilaments: PrintFilamentUI[] = data.filaments.map((f: {
        amsSlot: number | null;
        weightGrams: number;
        type: string;
        color: string;
      }) => {
        // Try to match with existing filament by type
        const matchingFilament = filaments.find(
          (fil) => fil.type.toLowerCase() === f.type.toLowerCase()
        );

        return {
          filamentId: matchingFilament?.id || null,
          weight: Math.round(f.weightGrams),
          amsSlot: f.amsSlot,
        };
      });

      // If no filaments were extracted, create at least one empty entry
      if (newFilaments.length === 0) {
        newFilaments.push({ filamentId: null, weight: 0, amsSlot: null });
      }

      setCostPrintJobs((prev) =>
        prev.map((job, i) =>
          i === jobIndex
            ? {
                ...job,
                printTime: data.printTimeHours || 0,
                source3mf: data.fileName,
                name: job.name || data.fileName.replace('.3mf', ''),
                filaments: newFilaments,
              }
            : job
        )
      );

      toast.success(`Fichier importé : ${data.printTimeHours}h, ${data.totalWeightGrams}g filament`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Erreur d\'importation');
    } finally {
      setParsing3mf(false);
      setImportingJobIndex(null);
    }
  };

  // Print job management
  // Get default machineId (auto-select if only one machine)
  const defaultMachineId = machines.length === 1 ? machines[0].id : null;

  const addPrintJob = () => {
    const newIndex = costPrintJobs.length + 1;
    setCostPrintJobs((prev) => [
      ...prev,
      {
        name: `Pièce ${newIndex}`,
        printTime: 0,
        machineId: defaultMachineId,
        source3mf: null,
        filaments: [{ filamentId: null, weight: 0, amsSlot: null }],
        expanded: true,
      },
    ]);
  };

  const removePrintJob = (index: number) => {
    if (costPrintJobs.length <= 1) {
      toast.error('Il faut au moins un travail d\'impression');
      return;
    }
    setCostPrintJobs((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePrintJob = (index: number, updates: Partial<PrintJobUI>) => {
    setCostPrintJobs((prev) =>
      prev.map((job, i) => (i === index ? { ...job, ...updates } : job))
    );
  };

  const addFilamentToJob = (jobIndex: number) => {
    setCostPrintJobs((prev) =>
      prev.map((job, i) =>
        i === jobIndex
          ? {
              ...job,
              filaments: [
                ...job.filaments,
                { filamentId: null, weight: 0, amsSlot: job.filaments.length },
              ],
            }
          : job
      )
    );
  };

  const removeFilamentFromJob = (jobIndex: number, filamentIndex: number) => {
    setCostPrintJobs((prev) =>
      prev.map((job, i) =>
        i === jobIndex
          ? {
              ...job,
              filaments: job.filaments.filter((_, fi) => fi !== filamentIndex),
            }
          : job
      )
    );
  };

  const updateFilamentInJob = (
    jobIndex: number,
    filamentIndex: number,
    updates: Partial<PrintFilamentUI>
  ) => {
    setCostPrintJobs((prev) =>
      prev.map((job, i) =>
        i === jobIndex
          ? {
              ...job,
              filaments: job.filaments.map((pf, fi) =>
                fi === filamentIndex ? { ...pf, ...updates } : pf
              ),
            }
          : job
      )
    );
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
          packagingCost: costPackaging,
          gadgetCost: costGadget,
          electricityCost: costElectricity,
          marginPercent: costMargin,
          notes: costNotes || null,
          printJobs: costPrintJobs.map((job) => ({
            name: job.name,
            printTime: job.printTime,
            machineId: job.machineId || null,
            source3mf: job.source3mf || null,
            filaments: job.filaments.map((pf) => ({
              filamentId: pf.filamentId || null,
              weight: pf.weight,
              amsSlot: pf.amsSlot,
            })),
          })),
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
    setCostPrintJobs([
      { name: 'Pièce 1', printTime: 0, machineId: defaultMachineId, source3mf: null, filaments: [{ filamentId: null, weight: 0, amsSlot: null }], expanded: true },
    ]);
    setCostPackaging(0);
    setCostGadget(0);
    setCostElectricity(0);
    setCostMargin(50);
    setCostNotes('');
  };

  const deleteProductCost = async (id: number) => {
    try {
      const res = await fetch(`/api/stock/product-costs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Coût supprimé');
      fetchData();
    } catch {
      toast.error('Erreur de suppression');
    }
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
      {/* Hidden file input for .3MF import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".3mf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && importingJobIndex !== null) {
            handle3mfImport(file, importingJobIndex);
          }
          // Reset input
          e.target.value = '';
          setImportingJobIndex(null);
        }}
      />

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
                      <div className="w-12 h-12 rounded-lg bg-slate-700 shrink-0 overflow-hidden">
                        {p.img && (
                          <img src={p.img} alt={p.name} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{p.name}</p>
                        <p className="text-xs text-slate-400">{formatPrice(p.price)}</p>
                      </div>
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

                {/* Print Jobs Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-slate-300 text-sm font-semibold">
                      Travaux d&apos;impression ({costPrintJobs.length})
                    </Label>
                    <Button
                      onClick={addPrintJob}
                      size="sm"
                      variant="outline"
                      className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10 text-xs h-7"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Ajouter pièce
                    </Button>
                  </div>

                  {costPrintJobs.map((job, jobIndex) => (
                    <div
                      key={jobIndex}
                      className="bg-slate-900/80 rounded-lg border border-slate-700 overflow-hidden"
                    >
                      {/* Job Header */}
                      <div
                        className="flex items-center gap-2 p-3 cursor-pointer"
                        onClick={() => updatePrintJob(jobIndex, { expanded: !job.expanded })}
                      >
                        <FileBox className="w-4 h-4 text-amber-400 shrink-0" />
                        <Input
                          value={job.name}
                          onChange={(e) => updatePrintJob(jobIndex, { name: e.target.value })}
                          onClick={(e) => e.stopPropagation()}
                          className="bg-transparent border-none text-sm text-white p-0 h-auto focus:ring-0 focus:outline-none flex-1"
                          placeholder="Nom de la pièce"
                        />
                        {job.source3mf && (
                          <Badge className="text-[10px] bg-blue-500/20 text-blue-400 border-blue-500/30 shrink-0">
                            3MF
                          </Badge>
                        )}
                        {job.expanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500" />
                        )}
                      </div>

                      {/* Job Content (collapsible) */}
                      {job.expanded && (
                        <div className="px-3 pb-3 space-y-3 border-t border-slate-700/50 pt-3">
                          {/* Import .3MF button */}
                          <button
                            onClick={() => {
                              setImportingJobIndex(jobIndex);
                              fileInputRef.current?.click();
                            }}
                            disabled={parsing3mf}
                            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-400 text-sm font-medium transition-colors disabled:opacity-50"
                          >
                            <Upload className="w-4 h-4" />
                            {parsing3mf && importingJobIndex === jobIndex
                              ? 'Analyse en cours...'
                              : 'Importer fichier .3MF'}
                          </button>
                          <p className="text-[10px] text-slate-500 text-center -mt-2">
                            Exportez depuis Bambu Studio après découpage. Le fichier n&apos;est jamais stocké.
                          </p>

                          {/* Print Time & Machine */}
                          <div className={machines.length <= 1 ? 'space-y-3' : 'grid grid-cols-2 gap-3'}>
                            <div>
                              <Label className="text-slate-300 text-xs">Temps (h)</Label>
                              <Input
                                type="number"
                                step="0.1"
                                value={job.printTime}
                                onChange={(e) => updatePrintJob(jobIndex, { printTime: Number(e.target.value) })}
                                className="bg-slate-700 border-slate-600 text-white mt-1"
                              />
                            </div>
                            {machines.length > 1 ? (
                              <div>
                                <Label className="text-slate-300 text-xs">Machine</Label>
                                <Select
                                  value={job.machineId?.toString() || ''}
                                  onValueChange={(v) => updatePrintJob(jobIndex, { machineId: Number(v) || null })}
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
                            ) : machines.length === 1 ? (
                              <div className="flex items-end">
                                <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-700/50 rounded-md mt-1 w-full">
                                  <span className="text-xs text-slate-400">🖨️</span>
                                  <span className="text-sm text-slate-300">{machines[0].name}</span>
                                  <span className="text-[10px] text-slate-500 ml-auto">{formatTND(machines[0].hourlyRate)}/h</span>
                                </div>
                              </div>
                            ) : null}
                          </div>

                          {/* Filaments for this job */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <Label className="text-slate-300 text-xs flex items-center gap-1.5">
                                <Palette className="w-3 h-3" />
                                Filaments ({job.filaments.length})
                              </Label>
                              <button
                                onClick={() => addFilamentToJob(jobIndex)}
                                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" />
                                Couleur AMS
                              </button>
                            </div>

                            {job.filaments.map((pf, filIndex) => (
                              <div key={filIndex} className="flex items-center gap-2">
                                {/* AMS indicator */}
                                {pf.amsSlot !== null && (
                                  <Badge className="text-[10px] bg-purple-500/20 text-purple-400 border-purple-500/30 shrink-0">
                                    AMS {pf.amsSlot}
                                  </Badge>
                                )}

                                {/* Filament select */}
                                <Select
                                  value={pf.filamentId?.toString() || ''}
                                  onValueChange={(v) => updateFilamentInJob(jobIndex, filIndex, { filamentId: Number(v) || null })}
                                >
                                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white h-8 text-xs flex-1">
                                    <SelectValue placeholder="Bobine" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-slate-800 border-slate-700 max-h-48">
                                    {filaments.map((f) => (
                                      <SelectItem key={f.id} value={f.id.toString()} className="text-slate-200 text-xs">
                                        <span className="flex items-center gap-1.5">
                                          <span
                                            className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                                            style={{ backgroundColor: f.colorHex }}
                                          />
                                          {f.color} ({f.type})
                                        </span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                {/* Weight input */}
                                <div className="relative w-20">
                                  <Input
                                    type="number"
                                    value={pf.weight}
                                    onChange={(e) => updateFilamentInJob(jobIndex, filIndex, { weight: Number(e.target.value) })}
                                    className="bg-slate-700 border-slate-600 text-white h-8 text-xs pr-5"
                                  />
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-500">g</span>
                                </div>

                                {/* Remove filament button */}
                                {job.filaments.length > 1 && (
                                  <button
                                    onClick={() => removeFilamentFromJob(jobIndex, filIndex)}
                                    className="w-6 h-6 flex items-center justify-center rounded text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Delete job button */}
                          {costPrintJobs.length > 1 && (
                            <button
                              onClick={() => removePrintJob(jobIndex)}
                              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-colors mt-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              Supprimer cette pièce
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Other Costs */}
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
                    <span className="text-slate-300 text-right">{formatTND(totals.totalFilamentCost)}</span>
                    <span className="text-slate-400">Coût machine:</span>
                    <span className="text-slate-300 text-right">{formatTND(totals.totalMachineCost)}</span>
                    <span className="text-slate-400">Emballage:</span>
                    <span className="text-slate-300 text-right">{formatTND(totals.packagingCostMillimes)}</span>
                    <span className="text-slate-400">Gadget:</span>
                    <span className="text-slate-300 text-right">{formatTND(totals.gadgetCostMillimes)}</span>
                    <span className="text-slate-400">Électricité:</span>
                    <span className="text-slate-300 text-right">{formatTND(totals.electricityCostMillimes)}</span>
                    <div className="col-span-2 border-t border-slate-700 my-1" />
                    <span className="text-slate-300 font-semibold">Coût total:</span>
                    <span className="text-white font-bold text-right">{formatTND(totals.totalCostMillimes)}</span>
                    <span className="text-slate-300 font-semibold">Prix suggéré:</span>
                    <span className="text-emerald-400 font-bold text-right">{formatTND(totals.suggestedPriceMillimes)}</span>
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
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{pc.productName}</p>

                        {/* Print jobs summary */}
                        <div className="mt-1.5 space-y-1">
                          {pc.printJobs.map((pj, pji) => (
                            <div key={pji} className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs text-slate-500">
                                {pj.name || `Pièce ${pji + 1}`}:
                              </span>
                              {pj.machineName && (
                                <span className="text-xs text-slate-400">
                                  🖨️ {pj.machineName} ({pj.printTime}h)
                                </span>
                              )}
                              {pj.filaments.map((pf, fi) => (
                                <span key={fi} className="flex items-center gap-0.5 text-xs text-slate-400">
                                  {pf.filamentColorHex && (
                                    <span
                                      className="w-2 h-2 rounded-full inline-block"
                                      style={{ backgroundColor: pf.filamentColorHex || '#999' }}
                                    />
                                  )}
                                  {pf.filamentColor || '?'} {pf.weight}g
                                  {pf.amsSlot !== null && (
                                    <span className="text-purple-400">AMS{pf.amsSlot}</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          ))}
                        </div>

                        {pc.notes && (
                          <p className="text-[10px] text-slate-500 mt-1 truncate">{pc.notes}</p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-400">Coût: {formatTND(pc.totalCost)}</p>
                        <p className="text-sm font-bold text-emerald-400">
                          {formatTND(pc.suggestedPrice)}
                        </p>
                        <p className="text-[10px] text-slate-500">Marge: {pc.marginPercent}%</p>
                        <button
                          onClick={() => deleteProductCost(pc.id)}
                          className="text-[10px] text-red-400/60 hover:text-red-400 mt-1 transition-colors"
                        >
                          Supprimer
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
    </div>
  );
}
