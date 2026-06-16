'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Plus,
  Pencil,
  Trash2,
  Sparkles,
  Search,
  Check,
  X,
  Eye,
  EyeOff,
  Gift,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';

/* ─── Pack config type ─── */
export interface PackConfigItem {
  key: string;
  emoji: string;
  nameFr: string;
  nameAr: string;
  badge: string;
  badgeColor: string;
  productIds: number[];
  giftProductId: number | null;
  order: number;
  isActive: boolean;
}

const DEFAULT_PACK: PackConfigItem = {
  key: '',
  emoji: '📦',
  nameFr: '',
  nameAr: '',
  badge: '',
  badgeColor: 'bg-yellow-500 text-white',
  productIds: [],
  giftProductId: null,
  order: 0,
  isActive: true,
};

const BADGE_COLORS = [
  { value: 'bg-yellow-500 text-white', label: '🏆 Or', preview: 'bg-yellow-500' },
  { value: 'bg-orange-500 text-white', label: '🔥 Orange', preview: 'bg-orange-500' },
  { value: 'bg-purple-500 text-white', label: '✨ Violet', preview: 'bg-purple-500' },
  { value: 'bg-blue-500 text-white', label: '🎌 Bleu', preview: 'bg-blue-500' },
  { value: 'bg-green-500 text-white', label: '🌿 Vert', preview: 'bg-green-500' },
  { value: 'bg-red-500 text-white', label: '🔴 Rouge', preview: 'bg-red-500' },
  { value: 'bg-pink-500 text-white', label: '💝 Rose', preview: 'bg-pink-500' },
];

/* ─── Default bundles (keyword-matched, used as initial seed) ─── */
const DEFAULT_BUNDLES: PackConfigItem[] = [
  {
    key: 'flexi',
    emoji: '🦁',
    nameFr: 'Pack Animaux Flex',
    nameAr: 'باقة حيوانات مرنة',
    badge: 'BEST-SELLER 🏆',
    badgeColor: 'bg-yellow-500 text-white',
    productIds: [],
    giftProductId: null,
    order: 0,
    isActive: true,
  },
  {
    key: 'bureau',
    emoji: '📱',
    nameFr: 'Pack Bureau & Tech',
    nameAr: 'باقة مكتب وتقنية',
    badge: 'POPULAIRE 🔥',
    badgeColor: 'bg-orange-500 text-white',
    productIds: [],
    giftProductId: null,
    order: 1,
    isActive: true,
  },
  {
    key: 'zen',
    emoji: '🍵',
    nameFr: 'Pack Zen & Déco',
    nameAr: 'باقة زن وديكور',
    badge: 'NOUVEAU ✨',
    badgeColor: 'bg-purple-500 text-white',
    productIds: [],
    giftProductId: null,
    order: 2,
    isActive: true,
  },
  {
    key: 'anime',
    emoji: '⚔️',
    nameFr: 'Pack Anime',
    nameAr: 'باقة أنمي',
    badge: 'EXCLUSIF 🎌',
    badgeColor: 'bg-blue-500 text-white',
    productIds: [],
    giftProductId: null,
    order: 3,
    isActive: true,
  },
];

// Keyword filters for auto-matching products to default bundles
const BUNDLE_FILTERS: Record<string, (p: ProductWithRelations) => boolean> = {
  flexi: (p) => {
    const n = p.name.toLowerCase();
    return n.includes('flexib') || n.includes('flexi')
      || n.includes('renard') || n.includes('tigre') || n.includes('lion')
      || n.includes('chat ') || n.includes('paresseux') || n.includes('lionne');
  },
  bureau: (p) => {
    const n = p.name.toLowerCase();
    return n.includes('support') || n.includes('robot') || n.includes('cube')
      || n.includes('porte-cart') || n.includes('carte visite') || n.includes('nfc')
      || n.includes('clicker') || n.includes('pieuvre');
  },
  zen: (p) => {
    const n = p.name.toLowerCase();
    return n.includes('encens') || n.includes('fleur') || n.includes('baleine')
      || n.includes('amour') || n.includes('infinie') || n.includes('mère')
      || n.includes('coton') || n.includes('moaï') || n.includes('samouraï')
      || n.includes('guerrier') || n.includes('coeur') || n.includes('cœur')
      || (p.cat === 'homedecor' && !n.includes('support'));
  },
  anime: (p) => {
    const n = p.name.toLowerCase();
    return p.cat === 'Anime'
      || n.includes('one piece') || n.includes('dragonball') || n.includes('luffy')
      || n.includes('stranger') || n.includes('chapeau de paille');
  },
};

/* ─── Helper: auth headers ─── */
function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined'
    ? localStorage.getItem('thunder3d-admin-token')
    : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/* ─── Packs Tab Component ─── */
export function PacksTab() {
  const { products } = useSiteData({ admin: true });
  const [packs, setPacks] = useState<PackConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [form, setForm] = useState<PackConfigItem>({ ...DEFAULT_PACK });

  // Product search in dialog
  const [productSearch, setProductSearch] = useState('');
  const [giftSearch, setGiftSearch] = useState('');

  // Delete confirmation
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  // Load packs from API, or seed defaults
  useEffect(() => {
    loadPacks();
  }, [products]);

  const loadPacks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/packs');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setPacks(data.map((p: PackConfigItem & { products?: ProductWithRelations[] }) => ({
            key: p.key,
            emoji: p.emoji,
            nameFr: p.nameFr,
            nameAr: p.nameAr || '',
            badge: p.badge || '',
            badgeColor: p.badgeColor || 'bg-yellow-500 text-white',
            productIds: p.productIds || [],
            giftProductId: p.giftProductId ?? null,
            order: p.order || 0,
            isActive: p.isActive !== false,
          })));
        } else {
          // No packs configured yet — seed with defaults using current products
          seedDefaultPacks();
        }
      } else {
        seedDefaultPacks();
      }
    } catch {
      seedDefaultPacks();
    }
    setLoading(false);
  };

  // Auto-seed: fill default bundles with matching products from DB
  const seedDefaultPacks = () => {
    const eligible = products.filter(p => p.price >= 10 && p.stock > 0);
    const giftProds = products.filter(p => p.isGift === true && p.stock > 0);

    const seeded = DEFAULT_BUNDLES.map(def => {
      const filterFn = BUNDLE_FILTERS[def.key];
      const matched = filterFn
        ? eligible.filter(filterFn).slice(0, 3).map(p => p.id)
        : [];
      // Auto-assign first gift product
      const firstGift = giftProds.length > 0 ? giftProds[0].id : null;
      return { ...def, productIds: matched, giftProductId: firstGift };
    });

    setPacks(seeded);
    // Auto-save the seeded packs
    if (seeded.some(p => p.productIds.length > 0)) {
      savePacks(seeded);
    }
  };

  // Save packs to API
  const savePacks = async (updatedPacks: PackConfigItem[]) => {
    setSaving(true);
    try {
      const res = await fetch('/api/packs', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ packs: updatedPacks }),
      });
      if (res.ok) {
        setPacks(updatedPacks);
        toast.success('Packs sauvegardés !');
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Erreur lors de la sauvegarde');
      }
    } catch {
      toast.error('Erreur réseau');
    }
    setSaving(false);
  };

  // Open dialog for new pack
  const handleNew = () => {
    setEditIndex(null);
    setForm({
      ...DEFAULT_PACK,
      key: `pack-${Date.now()}`,
      order: packs.length,
    });
    setProductSearch('');
    setGiftSearch('');
    setDialogOpen(true);
  };

  // Open dialog for editing
  const handleEdit = (index: number) => {
    setEditIndex(index);
    setForm({ ...packs[index] });
    setProductSearch('');
    setGiftSearch('');
    setDialogOpen(true);
  };

  // Delete pack
  const handleDelete = (index: number) => {
    const updated = packs.filter((_, i) => i !== index).map((p, i) => ({ ...p, order: i }));
    savePacks(updated);
    setDeleteIndex(null);
  };

  // Toggle active
  const handleToggleActive = (index: number) => {
    const updated = packs.map((p, i) =>
      i === index ? { ...p, isActive: !p.isActive } : p
    );
    savePacks(updated);
  };

  // Save dialog form
  const handleSaveForm = () => {
    if (!form.nameFr.trim()) {
      toast.error('Le nom du pack est requis');
      return;
    }

    let updated: PackConfigItem[];
    if (editIndex !== null) {
      updated = packs.map((p, i) => (i === editIndex ? { ...form } : p));
    } else {
      updated = [...packs, { ...form }];
    }
    savePacks(updated);
    setDialogOpen(false);
  };

  // Toggle product selection in form
  const toggleProduct = (productId: number) => {
    setForm(prev => {
      const ids = prev.productIds.includes(productId)
        ? prev.productIds.filter(id => id !== productId)
        : [...prev.productIds, productId];
      return { ...prev, productIds: ids };
    });
  };

  // Filtered products for selection dialog
  const filteredProducts = useMemo(() => {
    const search = productSearch.toLowerCase();
    return products
      .filter(p => p.price >= 10 && p.stock > 0)
      .filter(p =>
        !search || p.name.toLowerCase().includes(search) || String(p.id).includes(search)
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [products, productSearch]);

  // Gift products for selection
  const giftProducts = useMemo(() => {
    const search = giftSearch.toLowerCase();
    const gifts = products.filter(p => p.isGift === true && p.stock > 0);
    // Also include cheap products as gift options
    const cheapProducts = products.filter(p => p.price < 10 && p.stock > 0 && !p.isGift);
    const allGifts = [...gifts, ...cheapProducts];
    return allGifts.filter(p =>
      !search || p.name.toLowerCase().includes(search)
    );
  }, [products, giftSearch]);

  // Resolve product name by ID
  const getProductName = (id: number) => {
    const p = products.find(pr => pr.id === id);
    return p ? p.name : `#${id}`;
  };

  const getProductImg = (id: number) => {
    const p = products.find(pr => pr.id === id);
    return p?.img || '';
  };

  return (
    <div className="p-4 space-y-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-thunder-accent" />
            Packs Spéciale
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Gérez les packs et choisissez le cadeau gratuit pour chacun
          </p>
        </div>
        <Button
          size="sm"
          className="bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1"
          onClick={handleNew}
        >
          <Plus className="h-4 w-4" />
          Ajouter un pack
        </Button>
      </div>

      <Separator />

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">
          Chargement des packs...
        </div>
      ) : packs.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <Sparkles className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <p className="text-muted-foreground">Aucun pack configuré</p>
          <Button size="sm" variant="outline" className="gap-1" onClick={handleNew}>
            <Plus className="h-4 w-4" />
            Créer un pack
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {packs.map((pack, index) => (
            <Card
              key={pack.key}
              className={`transition-opacity ${!pack.isActive ? 'opacity-60' : ''}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  {/* Emoji */}
                  <div className="text-2xl flex-none w-10 text-center">
                    {pack.emoji}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground truncate">
                        {pack.nameFr}
                      </span>
                      {pack.badge && (
                        <Badge className={`${pack.badgeColor} text-[10px] px-1.5 py-0`}>
                          {pack.badge}
                        </Badge>
                      )}
                      {!pack.isActive && (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          Inactif
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      <span>{pack.productIds.length} produit(s)</span>
                      {pack.giftProductId && (
                        <span className="flex items-center gap-1 text-green-600">
                          <Gift className="h-3 w-3" />
                          Cadeau: {getProductName(pack.giftProductId)}
                        </span>
                      )}
                      {!pack.giftProductId && (
                        <span className="text-orange-500 text-xs">Pas de cadeau défini</span>
                      )}
                      {pack.nameAr && (
                        <span className="text-xs" dir="rtl">{pack.nameAr}</span>
                      )}
                    </div>

                    {/* Product thumbnails */}
                    {pack.productIds.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-2 overflow-x-auto">
                        {pack.productIds.slice(0, 6).map(id => (
                          <div key={id} className="relative w-10 h-10 rounded-md overflow-hidden bg-muted flex-none">
                            {getProductImg(id) ? (
                              <img
                                src={getProductImg(id)}
                                alt={getProductName(id)}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[8px] text-muted-foreground">
                                #{id}
                              </div>
                            )}
                          </div>
                        ))}
                        {pack.giftProductId && (
                          <div className="relative w-10 h-10 rounded-md overflow-hidden bg-green-100 border-2 border-green-400 flex-none">
                            <img
                              src={getProductImg(pack.giftProductId)}
                              alt={getProductName(pack.giftProductId)}
                              className="w-full h-full object-cover"
                            />
                            <Gift className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 text-green-600 bg-white rounded-full" />
                          </div>
                        )}
                        {pack.productIds.length > 6 && (
                          <span className="text-xs text-muted-foreground">
                            +{pack.productIds.length - 6}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-none">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0"
                      onClick={() => handleToggleActive(index)}
                      title={pack.isActive ? 'Désactiver' : 'Activer'}
                    >
                      {pack.isActive ? (
                        <Eye className="h-4 w-4 text-green-500" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0"
                      onClick={() => handleEdit(index)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
                      onClick={() => setDeleteIndex(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ─── Edit/Create Dialog ─── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-thunder-accent" />
              {editIndex !== null ? 'Modifier le pack' : 'Nouveau pack'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Name + Emoji row */}
            <div className="grid grid-cols-[60px_1fr_1fr] gap-3">
              <div>
                <Label>Emoji</Label>
                <Input
                  value={form.emoji}
                  onChange={e => setForm(prev => ({ ...prev, emoji: e.target.value }))}
                  className="text-center text-xl mt-1"
                  maxLength={4}
                />
              </div>
              <div>
                <Label>Nom (FR) *</Label>
                <Input
                  value={form.nameFr}
                  onChange={e => setForm(prev => ({
                    ...prev,
                    nameFr: e.target.value,
                    key: prev.key || `pack-${e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20)}`
                  }))}
                  placeholder="Pack Animaux Flex"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Nom (AR)</Label>
                <Input
                  value={form.nameAr}
                  onChange={e => setForm(prev => ({ ...prev, nameAr: e.target.value }))}
                  placeholder="باقة حيوانات مرنة"
                  dir="rtl"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Badge */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Badge (optionnel)</Label>
                <Input
                  value={form.badge}
                  onChange={e => setForm(prev => ({ ...prev, badge: e.target.value }))}
                  placeholder="BEST-SELLER 🏆"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Couleur du badge</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {BADGE_COLORS.map(c => (
                    <button
                      key={c.value}
                      type="button"
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${c.value} ${
                        form.badgeColor === c.value ? 'ring-2 ring-thunder-accent ring-offset-1' : ''
                      }`}
                      onClick={() => setForm(prev => ({ ...prev, badgeColor: c.value }))}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Separator />

            {/* Gift product selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-semibold flex items-center gap-1.5">
                  <Gift className="h-4 w-4 text-green-500" />
                  Cadeau gratuit pour ce pack
                </Label>
                {form.giftProductId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-xs text-red-500"
                    onClick={() => setForm(prev => ({ ...prev, giftProductId: null }))}
                  >
                    Retirer le cadeau
                  </Button>
                )}
              </div>

              {form.giftProductId ? (
                <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                  <div className="relative w-10 h-10 rounded overflow-hidden bg-green-100 border border-green-300 flex-none">
                    <img
                      src={getProductImg(form.giftProductId)}
                      alt={getProductName(form.giftProductId)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-green-800 truncate">
                      🎁 {getProductName(form.giftProductId)}
                    </div>
                    <div className="text-xs text-green-600">
                      {(products.find(p => p.id === form.giftProductId)?.price ?? 0) / 1000} TND • Cadeau gratuit
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() => setGiftSearch('')}
                  >
                    Changer
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative mb-2">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={giftSearch}
                      onChange={e => setGiftSearch(e.target.value)}
                      placeholder="Rechercher un cadeau..."
                      className="pl-9 h-9"
                    />
                  </div>
                  <ScrollArea className="h-[120px] border rounded-lg">
                    <div className="p-2 space-y-1">
                      {giftProducts.map(product => (
                        <button
                          key={product.id}
                          type="button"
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left hover:bg-green-50 transition-colors"
                          onClick={() => {
                            setForm(prev => ({ ...prev, giftProductId: product.id }));
                            setGiftSearch('');
                          }}
                        >
                          <div className="relative w-8 h-8 rounded overflow-hidden bg-muted flex-none">
                            <img src={product.img} alt={product.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{product.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {(product.price / 1000).toFixed(1)} TND
                              {product.isGift && <span className="text-green-600 ml-1">🎁 Cadeau</span>}
                            </div>
                          </div>
                          <Gift className="h-4 w-4 text-green-400 flex-none" />
                        </button>
                      ))}
                      {giftProducts.length === 0 && (
                        <div className="text-center py-4 text-sm text-muted-foreground">
                          Aucun produit cadeau trouvé
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </>
              )}
            </div>

            <Separator />

            {/* Product selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-sm font-semibold">
                  Produits du pack ({form.productIds.length} sélectionné{form.productIds.length !== 1 ? 's' : ''})
                </Label>
                {form.productIds.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-xs text-red-500"
                    onClick={() => setForm(prev => ({ ...prev, productIds: [] }))}
                  >
                    Tout désélectionner
                  </Button>
                )}
              </div>

              {/* Selected products chips */}
              {form.productIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {form.productIds.map(id => (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="gap-1 pr-1 text-xs cursor-pointer hover:bg-red-100"
                      onClick={() => toggleProduct(id)}
                    >
                      {getProductName(id)}
                      <X className="h-3 w-3 text-red-400" />
                    </Badge>
                  ))}
                </div>
              )}

              {/* Search */}
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={productSearch}
                  onChange={e => setProductSearch(e.target.value)}
                  placeholder="Rechercher un produit..."
                  className="pl-9 h-9"
                />
              </div>

              {/* Product list */}
              <ScrollArea className="h-[200px] border rounded-lg">
                <div className="p-2 space-y-1">
                  {filteredProducts.map(product => {
                    const isSelected = form.productIds.includes(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left transition-colors ${
                          isSelected
                            ? 'bg-thunder-accent/10 border border-thunder-accent/30'
                            : 'hover:bg-muted'
                        }`}
                        onClick={() => toggleProduct(product.id)}
                      >
                        <div className={`flex-none w-5 h-5 rounded border-2 flex items-center justify-center ${
                          isSelected ? 'bg-thunder-accent border-thunder-accent' : 'border-muted-foreground/30'
                        }`}>
                          {isSelected && <Check className="h-3 w-3 text-white" />}
                        </div>
                        <div className="relative w-8 h-8 rounded overflow-hidden bg-muted flex-none">
                          <img
                            src={product.img}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{product.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {(product.price / 1000).toFixed(1)} TND • Stock: {product.stock}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      Aucun produit trouvé
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              className="bg-thunder-accent hover:bg-thunder-accent-light text-white"
              onClick={handleSaveForm}
              disabled={!form.nameFr.trim()}
            >
              {editIndex !== null ? 'Enregistrer' : 'Créer le pack'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation ─── */}
      <Dialog open={deleteIndex !== null} onOpenChange={() => setDeleteIndex(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Supprimer ce pack ?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Le pack &quot;{deleteIndex !== null ? packs[deleteIndex]?.nameFr : ''}&quot; sera supprimé.
            Cette action est irréversible.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteIndex(null)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteIndex !== null && handleDelete(deleteIndex)}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
