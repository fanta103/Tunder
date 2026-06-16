'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Settings,
  Plus,
  Pencil,
  Trash2,
  Search,
  Package,
  FolderOpen,
  ShoppingCart,
  Minus,
  X,
  Database,
  Loader2,
  Lock,
  LogOut,
  Upload,
  Image as ImageIcon,
  Film,
  Video,
  ArrowUp,
  ArrowDown,
  Gift,
  Home,
  Zap,
  Sparkles,
  Star,
  Check,
} from 'lucide-react';
import { useSiteData, type ProductWithRelations, type CategoryDB, type DeliveryZoneDB } from '@/lib/use-data';
import { PacksTab } from '@/components/admin/packs-tab';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

// Product form state
interface ProductFormData {
  name: string;
  nameAr: string;
  slug: string;
  cat: string;
  price: number | string;
  originalPrice: number | string;
  img: string;
  badge: string;
  badgeAr: string;
  desc: string;
  descAr: string;
  stock: number | string;
  colors: { id?: number; colorId: string; name: string; nameAr: string; img: string }[];
  media: { id?: number; type: string; url: string; order: number }[];
}

const emptyProductForm: ProductFormData = {
  name: '',
  nameAr: '',
  slug: '',
  cat: '',
  price: '',
  originalPrice: '',
  img: '',
  badge: '',
  badgeAr: '',
  desc: '',
  descAr: '',
  stock: 10,
  colors: [],
  media: [],
};

// Category form state
interface CategoryFormData {
  id: string;
  name: string;
  nameAr: string;
  icon: string;
  order: number;
}

const ICON_OPTIONS = [
  'LayoutGrid', 'KeyRound', 'Gift', 'Paintbrush', 'Cpu', 'PenTool',
];

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  shipped: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  delivered: 'bg-green-500/20 text-green-400 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export function AdminPageClient() {
  const { products, categories, deliveryZones, settings, isLoading, refetch } = useSiteData({ admin: true });
  const queryClient = useQueryClient();

  // Upload state
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadConfig, setUploadConfig] = useState<{ cloudName: string; uploadPreset: string } | null>(null);

  // Load upload config once
  useEffect(() => {
    fetch('/api/upload')
      .then(r => r.json())
      .then(data => setUploadConfig({ cloudName: data.cloudName, uploadPreset: data.uploadPreset }))
      .catch(() => {});
  }, []);

  // Upload directly to Cloudinary from the browser (bypasses Vercel's 4.5MB body limit)
  const uploadFile = async (file: File, folder: string = 'products'): Promise<string> => {
    if (!uploadConfig) {
      throw new Error('Configuration d\'upload non disponible. Réessayez dans quelques secondes.');
    }

    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';
    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${uploadConfig.cloudName}/${resourceType}/upload`;

    const cloudinaryForm = new FormData();
    cloudinaryForm.append('file', file);
    cloudinaryForm.append('upload_preset', uploadConfig.uploadPreset);
    cloudinaryForm.append('folder', `thunder3d/${folder}`);

    const cloudinaryRes = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: cloudinaryForm,
    });

    if (!cloudinaryRes.ok) {
      const errData = await cloudinaryRes.json().catch(() => ({}));
      const errMsg = errData?.error?.message || 'Erreur Cloudinary';
      throw new Error(`Upload échoué: ${errMsg}`);
    }

    const result = await cloudinaryRes.json();
    return result.secure_url;
  };

  // Handle file upload for a specific field
  const handleFileUpload = async (
    file: File,
    field: string,
    index?: number
  ) => {
    const fieldKey = index !== undefined ? `${field}-${index}` : field;
    setUploadingField(fieldKey);

    try {
      const url = await uploadFile(file);

      if (field === 'img') {
        setProductForm({ ...productForm, img: url });
      } else if (field === 'color-img' && index !== undefined) {
        const colors = [...productForm.colors];
        colors[index] = { ...colors[index], img: url };
        setProductForm({ ...productForm, colors });
      } else if (field === 'media-url' && index !== undefined) {
        const media = [...productForm.media];
        const isVideo = file.type.startsWith('video/');
        media[index] = { ...media[index], url, type: isVideo ? 'video' : 'image' };
        setProductForm({ ...productForm, media });
      }

      toast.success('Fichier uploadé avec succès');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur lors de l\'upload';
      toast.error(message);
    } finally {
      setUploadingField(null);
    }
  };

  // Admin auth state
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [loginInput, setLoginInput] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [loginErrorMessage, setLoginErrorMessage] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Load token from localStorage on mount and verify it
  useEffect(() => {
    const stored = localStorage.getItem('thunder3d-admin-token');
    if (stored) {
      fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${stored}`,
        },
      }).then((res) => {
        if (res.status === 401) {
          localStorage.removeItem('thunder3d-admin-token');
          setAdminToken(null);
          setIsAuthenticated(false);
        } else {
          setAdminToken(stored);
          setIsAuthenticated(true);
        }
      }).catch(() => {
        localStorage.removeItem('thunder3d-admin-token');
        setAdminToken(null);
        setIsAuthenticated(false);
      });
    }
  }, []);

  const handleLogin = async () => {
    if (!loginInput.trim()) {
      setLoginError(true);
      setLoginErrorMessage('Veuillez entrer une clé');
      return;
    }

    setLoginLoading(true);
    setLoginError(false);
    setLoginErrorMessage('');

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${loginInput.trim()}`,
        },
      });

      if (res.status === 401) {
        setLoginError(true);
        setLoginErrorMessage('Clé incorrecte');
        setLoginLoading(false);
        return;
      }

      localStorage.setItem('thunder3d-admin-token', loginInput.trim());
      setAdminToken(loginInput.trim());
      setIsAuthenticated(true);
      setLoginInput('');
      setLoginError(false);
    } catch {
      setLoginError(true);
      setLoginErrorMessage('Erreur de connexion');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('thunder3d-admin-token');
    setAdminToken(null);
    setIsAuthenticated(false);
    setLoginInput('');
  };

  // Helper to get auth headers
  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (adminToken) {
      headers['Authorization'] = `Bearer ${adminToken}`;
    }
    return headers;
  };

  // Helper to check for 401 — returns false if unauthorized (no throw!)
  const checkAuthResponse = (res: Response): boolean => {
    if (res.status === 401) {
      handleLogout();
      toast.error('Session expirée. Veuillez vous reconnecter.');
      return false;
    }
    return true;
  };

  // Products tab state
  const [productSearch, setProductSearch] = useState('');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithRelations | null>(null);
  const [productForm, setProductForm] = useState<ProductFormData>(emptyProductForm);
  const [deleteProductDialog, setDeleteProductDialog] = useState<ProductWithRelations | null>(null);
  const [saving, setSaving] = useState(false);

  // Categories tab state
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDB | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormData>({ id: '', name: '', nameAr: '', icon: 'LayoutGrid', order: 0 });
  const [deleteCategoryDialog, setDeleteCategoryDialog] = useState<CategoryDB | null>(null);

  // Orders tab state
  const [orders, setOrders] = useState<Array<{
    id: number;
    customerName: string;
    customerPhone: string;
    customerZone: string;
    items: string;
    subtotal: number;
    deliveryFee: number;
    total: number;
    status: string;
    createdAt: string;
  }>>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);

  // Settings tab state
  const [settingsForm, setSettingsForm] = useState({
    email: '',
    whatsapp: '',
    instagram: '',
    facebook: '',
    whatsappUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    freeZones: '',
    deliveryFee: 8,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Reels tab state
  const [reels, setReels] = useState<Array<{id: number; title: string; type: string; url: string; poster: string | null; order: number}>>([]);
  const [loadingReels, setLoadingReels] = useState(false);
  const [reelForm, setReelForm] = useState({ title: '', type: 'video', url: '', poster: '', order: 0 });
  const [reelDialogOpen, setReelDialogOpen] = useState(false);
  const [editingReel, setEditingReel] = useState<{id: number; title: string; type: string; url: string; poster: string | null; order: number} | null>(null);
  const [batchUploading, setBatchUploading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  // Reviews moderation state
  interface PendingReview {
    id: number;
    productId: number;
    name: string;
    rating: number;
    comment: string;
    published: boolean;
    createdAt: string;
    product: { id: number; name: string; slug: string } | null;
  }
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);

  // Active tab — auto-load data on tab switch
  const [activeTab, setActiveTab] = useState('products');

  // Seeding state
  const [seeding, setSeeding] = useState(false);

  // DB Migration state
  const [migrating, setMigrating] = useState(false);

  // Migrate DB
  const handleMigrate = async () => {
    setMigrating(true);
    try {
      const res = await fetch('/api/db-migrate', { method: 'POST', headers: { ...getAuthHeaders(), 'x-confirm-migrate': 'yes' } });
      if (!checkAuthResponse(res)) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      toast.success(`Migration OK: ${data.results?.join(', ')}`);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la migration');
    } finally {
      setMigrating(false);
    }
  };

  // Load reels
  const loadReels = async () => {
    setLoadingReels(true);
    try {
      const res = await fetch('/api/reels', { headers: getAuthHeaders() });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        handleLogout();
        return;
      }
      if (!res.ok) {
        toast.error('Erreur serveur lors du chargement des reels');
        return;
      }
      const data = await res.json();
      // Validate: API must return an array
      if (Array.isArray(data)) {
        setReels(data);
      } else {
        console.error('Reels API returned non-array:', data);
        setReels([]);
        toast.error('Format de données invalide pour les reels');
      }
    } catch {
      toast.error('Erreur lors du chargement des reels');
    } finally {
      setLoadingReels(false);
    }
  };

  // Load orders
  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/orders', { headers: getAuthHeaders() });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        handleLogout();
        return;
      }
      if (!res.ok) {
        toast.error('Erreur serveur lors du chargement des commandes');
        return;
      }
      const data = await res.json();
      // Validate: API must return an array
      if (Array.isArray(data)) {
        setOrders(data);
      } else {
        console.error('Orders API returned non-array:', data);
        setOrders([]);
        toast.error('Format de données invalide pour les commandes');
      }
    } catch {
      toast.error('Erreur lors du chargement des commandes');
    } finally {
      setLoadingOrders(false);
    }
  };

  // Auto-load data when switching to reels or orders tab
  useEffect(() => {
    if (!isAuthenticated || !adminToken) return;
    if (activeTab === 'reels' && reels.length === 0) loadReels();
    if (activeTab === 'orders' && orders.length === 0) loadOrders();
    if (activeTab === 'reviews') loadPendingReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isAuthenticated]);

  // Poll pending reviews count on mount + every 60s (for the badge)
  useEffect(() => {
    if (!isAuthenticated || !adminToken) return;
    const fetchCount = () => {
      fetch('/api/reviews/count', { headers: getAuthHeaders() })
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && typeof data.pending === 'number') {
            setPendingReviewsCount(data.pending);
          }
        })
        .catch(() => {});
    };
    fetchCount();
    const interval = setInterval(fetchCount, 60_000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, adminToken]);

  // Load pending reviews for the moderation tab
  const loadPendingReviews = async () => {
    setLoadingReviews(true);
    try {
      const res = await fetch('/api/reviews/pending', { headers: getAuthHeaders() });
      if (res.status === 401) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        handleLogout();
        return;
      }
      if (!res.ok) {
        toast.error('Erreur serveur');
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setPendingReviews(data);
        setPendingReviewsCount(data.length);
      } else {
        setPendingReviews([]);
      }
    } catch {
      toast.error('Erreur lors du chargement des avis');
    } finally {
      setLoadingReviews(false);
    }
  };

  // Approve a pending review (set published=true)
  const approveReview = async (id: number) => {
    try {
      const res = await fetch(`/api/reviews/${id}`, {
        method: 'PUT',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: true }),
      });
      if (!res.ok) throw new Error();
      toast.success('Avis approuvé et publié');
      setPendingReviews(prev => prev.filter(r => r.id !== id));
      setPendingReviewsCount(prev => Math.max(0, prev - 1));
    } catch {
      toast.error("Erreur lors de l'approbation");
    }
  };

  // Reject + delete a pending review
  const rejectReview = async (id: number) => {
    try {
      const res = await fetch(`/api/reviews/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error();
      toast.success('Avis supprimé');
      setPendingReviews(prev => prev.filter(r => r.id !== id));
      setPendingReviewsCount(prev => Math.max(0, prev - 1));
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  // Sync settings form when settings load
  useEffect(() => {
    if (settings) {
      setSettingsForm({
        email: settings.email,
        whatsapp: settings.whatsapp,
        instagram: settings.instagram,
        facebook: settings.facebook,
        whatsappUrl: settings.whatsappUrl,
        instagramUrl: settings.instagramUrl,
        facebookUrl: settings.facebookUrl,
        freeZones: settings.freeZones,
        deliveryFee: settings.deliveryFee,
      });
    }
  }, [settings]);

  // Generate slug from name
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  };

  // Product CRUD
  const handleNewProduct = () => {
    setEditingProduct(null);
    setProductForm(emptyProductForm);
    setProductDialogOpen(true);
  };

  const handleEditProduct = (product: ProductWithRelations) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      nameAr: product.nameAr || '',
      slug: product.slug,
      cat: product.cat,
      price: product.price,
      originalPrice: product.originalPrice || '',
      img: product.img,
      badge: product.badge || '',
      badgeAr: product.badgeAr || '',
      desc: product.desc || '',
      descAr: product.descAr || '',
      stock: product.stock,
      colors: product.colors.map((c) => ({ id: c.id, colorId: c.colorId, name: c.name, nameAr: c.nameAr || '', img: c.img })),
      media: (product.media || []).map((m) => ({ id: m.id, type: m.type, url: m.url, order: m.order })),
    });
    setProductDialogOpen(true);
  };

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.cat || !productForm.price) {
      toast.error('Veuillez remplir les champs obligatoires (Nom, Catégorie, Prix)');
      return;
    }

    setSaving(true);
    try {
      const slug = generateSlug(productForm.slug || productForm.name);
      const payload = {
        name: productForm.name,
        nameAr: productForm.nameAr || null,
        slug,
        cat: productForm.cat,
        price: parseInt(String(productForm.price)),
        originalPrice: productForm.originalPrice ? parseInt(String(productForm.originalPrice)) : null,
        img: productForm.img || '',
        badge: productForm.badge || '',
        badgeAr: productForm.badgeAr || null,
        desc: productForm.desc || '',
        descAr: productForm.descAr || null,
        stock: parseInt(String(productForm.stock)) || 10,
        colors: productForm.colors,
        media: productForm.media,
      };

      if (editingProduct) {
        const res = await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
        if (!checkAuthResponse(res)) return;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Erreur serveur');
        }
        toast.success('Produit mis à jour');
      } else {
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
        if (!checkAuthResponse(res)) return;
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Erreur serveur');
        }
        toast.success('Produit créé');
      }

      setProductDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur lors de la sauvegarde du produit";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteProductDialog) return;
    try {
      const res = await fetch(`/api/products/${deleteProductDialog.id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!checkAuthResponse(res)) return;
      if (!res.ok) throw new Error();
      toast.success('Produit supprimé');
      setDeleteProductDialog(null);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleStockChange = async (product: ProductWithRelations, delta: number) => {
    const newStock = Math.max(0, product.stock + delta);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          name: product.name,
          nameAr: product.nameAr || null,
          slug: product.slug,
          cat: product.cat,
          price: product.price,
          originalPrice: product.originalPrice,
          img: product.img,
          badge: product.badge,
          badgeAr: product.badgeAr || null,
          desc: product.desc,
          descAr: product.descAr || null,
          stock: newStock,
          isGift: product.isGift || false,
          personalizable: product.personalizable || false,
          colors: product.colors.map((c) => ({ id: c.id, colorId: c.colorId, name: c.name, nameAr: c.nameAr || '', img: c.img })),
          media: (product.media || []).map((m) => ({ id: m.id, type: m.type, url: m.url, order: m.order })),
        }),
      });
      if (!res.ok) throw new Error();
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(`Stock mis à jour : ${newStock}`);
    } catch {
      toast.error('Erreur lors de la mise à jour du stock');
    }
  };

  // Category CRUD
  const handleNewCategory = () => {
    setEditingCategory(null);
    setCategoryForm({ id: '', name: '', nameAr: '', icon: 'LayoutGrid', order: categories.length });
    setCategoryDialogOpen(true);
  };

  const handleEditCategory = (cat: CategoryDB) => {
    setEditingCategory(cat);
    setCategoryForm({ id: cat.id, name: cat.name, nameAr: cat.nameAr || '', icon: cat.icon, order: cat.order });
    setCategoryDialogOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryForm.id || !categoryForm.name) {
      toast.error('Veuillez remplir les champs obligatoires');
      return;
    }
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(categoryForm),
      });
      if (!checkAuthResponse(res)) return;
      toast.success(editingCategory ? 'Catégorie mise à jour' : 'Catégorie créée');
      setCategoryDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCategoryDialog) return;
    try {
      const res = await fetch(`/api/categories/${deleteCategoryDialog.id}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!checkAuthResponse(res)) return;
      toast.success('Catégorie supprimée');
      setDeleteCategoryDialog(null);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch {
      toast.error("Erreur lors de la suppression");
    }
  };

  // Order status update
  const handleOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      if (!checkAuthResponse(res)) return;
      if (!res.ok) throw new Error();
      toast.success('Statut mis à jour');
      loadOrders();
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  // Settings save
  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(settingsForm),
      });
      if (!checkAuthResponse(res)) return;
      if (!res.ok) throw new Error();
      toast.success('Paramètres sauvegardés');
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    } catch {
      toast.error('Erreur lors de la sauvegarde');
    } finally {
      setSavingSettings(false);
    }
  };

  // Seed
  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await fetch('/api/seed', { method: 'POST', headers: getAuthHeaders() });
      if (!checkAuthResponse(res)) return;
      if (!res.ok) throw new Error();
      toast.success('Base de données réinitialisée');
      refetch();
    } catch {
      toast.error('Erreur lors du seeding');
    } finally {
      setSeeding(false);
    }
  };

  // Filter products
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.cat.toLowerCase().includes(productSearch.toLowerCase())
  );

  // Group products by category for Order tab
  const productsByCategory = categories
    .filter((c) => c.id !== 'all')
    .map((cat) => ({
      ...cat,
      products: products.filter((p) => p.cat === cat.id).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    }))
    .filter((cat) => cat.products.length > 0);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5 text-thunder-dimmed hover:text-thunder-accent transition-colors">
              <Home className="h-4 w-4" />
              <span className="text-sm hidden sm:inline">Accueil</span>
            </Link>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-thunder-accent" />
              <h1 className="text-base font-semibold">Administration</h1>
            </div>
          </div>
          {isAuthenticated && (
            <div className="flex items-center gap-2">
              <Link href="/gestion" className="text-xs text-thunder-dimmed hover:text-thunder-accent transition-colors flex items-center gap-1">
                <Database className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Gestion Stock</span>
              </Link>
              <Separator orientation="vertical" className="h-5" />
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-thunder-dimmed" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Déconnexion
              </Button>
            </div>
          )}
        </div>
      </header>

      {!isAuthenticated ? (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)] p-8">
          <div className="w-full max-w-sm space-y-6">
            <div className="flex flex-col items-center gap-3">
              <div className="h-20 w-20 rounded-full bg-thunder-accent/15 flex items-center justify-center">
                <Zap className="h-10 w-10 text-thunder-accent" />
              </div>
              <h2 className="text-xl font-semibold">Thunder 3D — Administration</h2>
              <p className="text-sm text-thunder-dimmed text-center">
                Entrez la clé d&apos;administration pour accéder au tableau de bord.
              </p>
            </div>
            <div className="space-y-3">
              <Input
                type="password"
                placeholder="Clé d'administration"
                value={loginInput}
                onChange={(e) => { setLoginInput(e.target.value); setLoginError(false); setLoginErrorMessage(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
                className="h-11 text-center"
                disabled={loginLoading}
              />
              {loginError && (
                <p className="text-xs text-destructive text-center">{loginErrorMessage || 'Clé incorrecte'}</p>
              )}
              <Button
                className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2 h-11"
                onClick={handleLogin}
                disabled={loginLoading}
              >
                {loginLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                {loginLoading ? 'Vérification...' : 'Déverrouiller'}
              </Button>
            </div>
            <div className="text-center">
              <Link href="/" className="text-xs text-thunder-dimmed hover:text-thunder-accent transition-colors">
                Retour à l&apos;accueil
              </Link>
            </div>
          </div>
        </div>
      ) : (

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-[calc(100vh-3.5rem)]">
        <div className="px-4 pt-3 border-b border-border bg-background/95">
          <TabsList className="w-full max-w-3xl grid grid-cols-8">
            <TabsTrigger value="products" className="text-xs gap-1">
              <Package className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Produits</span>
            </TabsTrigger>
            <TabsTrigger value="order" className="text-xs gap-1">
              <ArrowUp className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ordre</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="text-xs gap-1">
              <FolderOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Catégories</span>
            </TabsTrigger>
            <TabsTrigger value="packs" className="text-xs gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Packs</span>
            </TabsTrigger>
            <TabsTrigger value="reels" className="text-xs gap-1">
              <Film className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reels</span>
            </TabsTrigger>
            <TabsTrigger value="orders" className="text-xs gap-1">
              <ShoppingCart className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Commandes</span>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="text-xs gap-1 relative">
              <Star className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Avis</span>
              {pendingReviewsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                  {pendingReviewsCount > 99 ? '99+' : pendingReviewsCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs gap-1">
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Paramètres</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Products Tab */}
        <TabsContent value="products" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-7xl mx-auto">
              {/* Toolbar */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-thunder-dimmed" />
                  <Input
                    placeholder="Rechercher un produit..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="pl-9 h-9 bg-card"
                  />
                </div>
                <Button size="sm" className="bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1" onClick={handleNewProduct}>
                  <Plus className="h-4 w-4" />
                  Ajouter
                </Button>
                <Button size="sm" variant="outline" className="gap-1" onClick={handleMigrate} disabled={migrating}>
                  {migrating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                  Migrate
                </Button>
                <Button size="sm" variant="outline" className="gap-1" onClick={handleSeed} disabled={seeding}>
                  {seeding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                  Seed
                </Button>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-thunder-accent" />
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Img</TableHead>
                        <TableHead>Nom</TableHead>
                        <TableHead className="hidden md:table-cell">Catégorie</TableHead>
                        <TableHead className="text-right">Prix</TableHead>
                        <TableHead className="text-center">Stock</TableHead>
                        <TableHead className="hidden sm:table-cell">Badge</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredProducts.map((product) => (
                          <TableRow
                            key={product.id}
                            className="border-b border-border hover:bg-thunder-hover/50 transition-colors"
                          >
                            <TableCell>
                              {product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? (
                                <img
                                  src={product.img}
                                  alt={product.name}
                                  className="h-10 w-10 rounded-md object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).outerHTML = '<div class="h-10 w-10 rounded-md bg-thunder-surface flex items-center justify-center text-xs text-thunder-dimmed">?</div>';
                                  }}
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-md bg-thunder-surface flex items-center justify-center text-lg">
                                  {product.img || '?'}
                                </div>
                              )}
                            </TableCell>
                            <TableCell className="font-medium text-sm max-w-[150px] truncate">
                              {product.name}
                            </TableCell>
                            <TableCell className="hidden md:table-cell text-xs text-thunder-dimmed">
                              {product.cat}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-thunder-accent text-sm">
                              <div className="flex flex-col items-end">
                                <span>{product.price} TND</span>
                                {product.originalPrice && (
                                  <span className="text-[10px] text-thunder-dimmed line-through">{product.originalPrice} TND</span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => handleStockChange(product, -1)}
                                >
                                  <Minus className="h-3 w-3" />
                                </Button>
                                <span className={`text-sm font-medium w-8 text-center ${product.stock <= 3 ? 'text-amber-500' : 'text-foreground'}`}>
                                  {product.stock}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => handleStockChange(product, 1)}
                                >
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell className="hidden sm:table-cell">
                              {product.badge && (
                                <Badge variant="outline" className="text-[10px]">
                                  {product.badge}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => handleEditProduct(product)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive"
                                  onClick={() => setDeleteProductDialog(product)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                  {filteredProducts.length === 0 && (
                    <div className="flex items-center justify-center py-8 text-thunder-dimmed text-sm">
                      Aucun produit trouvé
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Order Tab — Reorder products by category + manage gifts */}
        <TabsContent value="order" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-7xl mx-auto">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-thunder-dimmed">Réordonner les produits dans chaque catégorie et gérer les cadeaux gratuits</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1.5 shrink-0 border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/products/reorder', {
                        method: 'POST',
                        headers: getAuthHeaders(),
                        body: JSON.stringify({ normalize: true }),
                      });
                      if (!res.ok) throw new Error();
                      const data = await res.json();
                      toast.success(`${data.updated || 0} produits réordonnés`);
                      queryClient.invalidateQueries({ queryKey: ['products'] });
                    } catch {
                      toast.error('Erreur lors de la réorganisation');
                    }
                  }}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  Normaliser
                </Button>
              </div>

              {productsByCategory.map((cat) => (
                <Card key={cat.id} className="bg-card/50">
                  <CardHeader className="p-3 pb-1">
                    <CardTitle className="text-sm flex items-center gap-2">
                      {cat.name}
                      <Badge variant="outline" className="text-[10px]">{cat.products.length} produits</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-1">
                    <div className="space-y-1">
                      {cat.products.map((product, idx) => (
                        <div
                          key={product.id}
                          className="flex items-center gap-2 p-1.5 rounded-md hover:bg-thunder-hover/50 transition-colors"
                        >
                          <span className="text-xs text-thunder-dimmed w-5 text-right">{idx + 1}</span>
                          {product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? (
                            <img src={product.img} alt={product.name} className="h-7 w-7 rounded object-cover" />
                          ) : (
                            <div className="h-7 w-7 rounded bg-thunder-surface" />
                          )}
                          <span className="text-sm flex-1 truncate">{product.name}</span>
                          {product.isGift && (
                            <Badge className="text-[9px] h-4 bg-pink-500/20 text-pink-400 border-pink-500/30">
                              <Gift className="h-2.5 w-2.5 mr-0.5" />
                              Cadeau
                            </Badge>
                          )}
                          <div className="flex items-center gap-0.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              disabled={idx === 0}
                              onClick={async () => {
                                try {
                                  const res = await fetch('/api/products/reorder', {
                                    method: 'POST',
                                    headers: getAuthHeaders(),
                                    body: JSON.stringify({ productId: product.id, direction: 'up' }),
                                  });
                                  if (!checkAuthResponse(res)) return;
                                  if (!res.ok) throw new Error();
                                  queryClient.invalidateQueries({ queryKey: ['products'] });
                                } catch {
                                  toast.error('Erreur');
                                }
                              }}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              disabled={idx === cat.products.length - 1}
                              onClick={async () => {
                                try {
                                  const res = await fetch('/api/products/reorder', {
                                    method: 'POST',
                                    headers: getAuthHeaders(),
                                    body: JSON.stringify({ productId: product.id, direction: 'down' }),
                                  });
                                  if (!checkAuthResponse(res)) return;
                                  if (!res.ok) throw new Error();
                                  queryClient.invalidateQueries({ queryKey: ['products'] });
                                } catch {
                                  toast.error('Erreur');
                                }
                              }}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={`h-6 w-6 ${product.isGift ? 'text-pink-400' : 'text-thunder-dimmed'}`}
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/products/${product.id}`, {
                                    method: 'PUT',
                                    headers: getAuthHeaders(),
                                    body: JSON.stringify({
                                      name: product.name,
                                      nameAr: product.nameAr || null,
                                      slug: product.slug,
                                      cat: product.cat,
                                      price: product.price,
                                      originalPrice: product.originalPrice,
                                      img: product.img,
                                      badge: product.badge,
                                      badgeAr: product.badgeAr || null,
                                      desc: product.desc,
                                      descAr: product.descAr || null,
                                      stock: product.stock,
                                      isGift: !product.isGift,
                                      personalizable: product.personalizable || false,
                                      colors: product.colors.map((c) => ({ id: c.id, colorId: c.colorId, name: c.name, nameAr: c.nameAr || '', img: c.img })),
                                      media: (product.media || []).map((m) => ({ id: m.id, type: m.type, url: m.url, order: m.order })),
                                    }),
                                  });
                                  if (!checkAuthResponse(res)) return;
                                  if (!res.ok) throw new Error();
                                  queryClient.invalidateQueries({ queryKey: ['products'] });
                                  toast.success(product.isGift ? 'Cadeau retiré' : 'Marqué comme cadeau');
                                } catch {
                                  toast.error('Erreur');
                                }
                              }}
                            >
                              <Gift className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-7xl mx-auto">
              <div className="flex items-center justify-between">
                <p className="text-sm text-thunder-dimmed">Gérer les catégories de produits</p>
                <Button size="sm" className="bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1" onClick={handleNewCategory}>
                  <Plus className="h-4 w-4" />
                  Ajouter
                </Button>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-thunder-accent" />
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Nom</TableHead>
                        <TableHead className="hidden md:table-cell">Nom (AR)</TableHead>
                        <TableHead className="hidden sm:table-cell">Icône</TableHead>
                        <TableHead className="text-center">Ordre</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.filter((c) => c.id !== 'all').map((cat) => (
                        <TableRow key={cat.id} className="border-b border-border hover:bg-thunder-hover/50 transition-colors">
                          <TableCell className="text-xs font-mono text-thunder-dimmed">{cat.id}</TableCell>
                          <TableCell className="font-medium text-sm">{cat.name}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-thunder-dimmed" dir="rtl">{cat.nameAr || '-'}</TableCell>
                          <TableCell className="hidden sm:table-cell text-xs">{cat.icon}</TableCell>
                          <TableCell className="text-center text-sm">{cat.order}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEditCategory(cat)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteCategoryDialog(cat)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Packs Tab */}
        <TabsContent value="packs" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <PacksTab />
          </ScrollArea>
        </TabsContent>

        {/* Reels Tab */}
        <TabsContent value="reels" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-7xl mx-auto">
              <div className="flex items-center justify-between">
                <p className="text-sm text-thunder-dimmed">Gérer les reels vidéo</p>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" className="gap-1" onClick={loadReels} disabled={loadingReels}>
                    <Film className="h-4 w-4" />
                    Rafraîchir
                  </Button>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        setBatchUploading(true);
                        setBatchProgress({ current: 0, total: files.length });
                        try {
                          for (let i = 0; i < files.length; i++) {
                            setBatchProgress({ current: i, total: files.length });
                            const url = await uploadFile(files[i], 'reels');
                            await fetch('/api/reels', {
                              method: 'POST',
                              headers: getAuthHeaders(),
                              body: JSON.stringify({ title: files[i].name.replace(/\.[^.]+$/, ''), type: 'video', url, order: 0 }),
                            });
                          }
                          setBatchProgress({ current: files.length, total: files.length });
                          toast.success(`${files.length} reel(s) ajouté(s)`);
                          loadReels();
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : 'Erreur upload');
                        } finally {
                          setBatchUploading(false);
                        }
                        e.target.value = '';
                      }}
                    />
                    <Button variant="outline" size="sm" className="gap-1" disabled={batchUploading}>
                      {batchUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      {batchUploading ? `${batchProgress.current}/${batchProgress.total}` : 'Upload multiple'}
                    </Button>
                  </label>
                  <Button size="sm" className="bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1" onClick={() => { setEditingReel(null); setReelForm({ title: '', type: 'video', url: '', poster: '', order: reels.length }); setReelDialogOpen(true); }}>
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </Button>
                </div>
              </div>

              {loadingReels ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-thunder-accent" />
                </div>
              ) : reels.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-thunder-dimmed text-sm">
                  Aucun reel. Cliquez sur &quot;Ajouter&quot; pour commencer.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {reels.sort((a, b) => a.order - b.order).map((reel) => (
                    <Card key={reel.id} className="bg-card/50 overflow-hidden">
                      <div className="aspect-[9/16] bg-thunder-surface relative">
                        {reel.type === 'video' ? (
                          <video src={reel.url} className="w-full h-full object-cover" muted poster={reel.poster || undefined} />
                        ) : (
                          <img src={reel.url} alt={reel.title} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute top-2 left-2">
                          <Badge className="text-[9px] h-4 bg-red-500/80 text-white">
                            <Film className="h-2.5 w-2.5 mr-0.5" />
                            {reel.type === 'video' ? 'Vidéo' : 'Image'}
                          </Badge>
                        </div>
                      </div>
                      <CardContent className="p-2">
                        <p className="text-xs font-medium truncate">{reel.title}</p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[10px] text-thunder-dimmed">Ordre: {reel.order}</span>
                          <div className="flex items-center gap-0.5">
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditingReel(reel); setReelForm({ title: reel.title, type: reel.type, url: reel.url, poster: reel.poster || '', order: reel.order }); setReelDialogOpen(true); }}>
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={async () => {
                              try {
                                const res = await fetch(`/api/reels/${reel.id}`, { method: 'DELETE', headers: getAuthHeaders() });
                                if (!checkAuthResponse(res)) return;
                                if (!res.ok) throw new Error();
                                toast.success('Reel supprimé');
                                loadReels();
                              } catch {
                                toast.error('Erreur lors de la suppression');
                              }
                            }}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Orders Tab */}
        <TabsContent value="orders" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-3 max-w-7xl mx-auto">
              <div className="flex items-center justify-between">
                <p className="text-sm text-thunder-dimmed">Gérer les commandes clients</p>
                <Button size="sm" variant="outline" className="gap-1" onClick={loadOrders}>
                  <ShoppingCart className="h-4 w-4" />
                  Rafraîchir
                </Button>
              </div>

              {loadingOrders ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-thunder-accent" />
                </div>
              ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-thunder-dimmed">
                  <ShoppingCart className="h-10 w-10 mb-2 opacity-30" />
                  <p className="text-sm">Aucune commande pour le moment</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={loadOrders}>
                    Charger les commandes
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {orders.map((order) => (
                    <Card key={order.id} className="bg-card/50">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-thunder-dimmed">#{order.id}</span>
                            <span className="text-sm font-medium">{order.customerName}</span>
                          </div>
                          <Badge className={`text-[10px] ${STATUS_COLORS[order.status] || ''}`}>
                            {STATUS_LABELS[order.status] || order.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-thunder-dimmed">
                          <span>{order.customerPhone}</span>
                          <span>-</span>
                          <span>{order.customerZone}</span>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm font-semibold text-thunder-accent">{order.total} TND</span>
                          <span className="text-[10px] text-thunder-dimmed">{new Date(order.createdAt).toLocaleDateString('fr-FR')}</span>
                        </div>

                        {selectedOrder === order.id && (
                          <div className="mt-2 pt-2 border-t border-border space-y-1">
                            <p className="text-xs text-thunder-dimmed whitespace-pre-wrap">{order.items}</p>
                            <div className="flex items-center justify-between text-xs">
                              <span>Sous-total: {order.subtotal} TND</span>
                              <span>Livraison: {order.deliveryFee} TND</span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => setSelectedOrder(selectedOrder === order.id ? null : order.id)}
                          >
                            {selectedOrder === order.id ? 'Masquer' : 'Détails'}
                          </Button>
                          <Select
                            value={order.status}
                            onValueChange={(value) => handleOrderStatus(order.id, value)}
                          >
                            <SelectTrigger className="h-7 w-32 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">En attente</SelectItem>
                              <SelectItem value="confirmed">Confirmée</SelectItem>
                              <SelectItem value="shipped">Expédiée</SelectItem>
                              <SelectItem value="delivered">Livrée</SelectItem>
                              <SelectItem value="cancelled">Annulée</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Reviews Moderation Tab */}
        <TabsContent value="reviews" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-3xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Avis en attente de modération</h2>
                  <p className="text-sm text-thunder-dimmed">
                    Les nouveaux avis sont masqués jusqu'à votre approbation.
                  </p>
                </div>
                <Button size="sm" variant="outline" className="gap-1" onClick={loadPendingReviews} disabled={loadingReviews}>
                  {loadingReviews ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                  Actualiser
                </Button>
              </div>

              {loadingReviews ? (
                <div className="text-center py-12 text-thunder-dimmed">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                  Chargement...
                </div>
              ) : pendingReviews.length === 0 ? (
                <div className="text-center py-12 text-thunder-dimmed">
                  <Check className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Aucun avis en attente. Tout est à jour !</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingReviews.map((review) => (
                    <Card key={review.id} className="bg-card/50">
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm">{review.name}</span>
                              <span className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-3 w-3 ${i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
                                  />
                                ))}
                              </span>
                              <Badge variant="outline" className="text-[10px]">
                                {review.product?.name || `Produit #${review.productId}`}
                              </Badge>
                            </div>
                            <p className="text-xs text-thunder-dimmed mt-1">
                              {new Date(review.createdAt).toLocaleString('fr-FR')}
                            </p>
                            <p className="text-sm mt-2 whitespace-pre-wrap break-words">{review.comment}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 pt-2 border-t border-border/50">
                          <Button
                            size="sm"
                            className="gap-1 bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => approveReview(review.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approuver
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="gap-1"
                            onClick={() => rejectReview(review.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Rejeter
                          </Button>
                          {review.product?.slug && (
                            <a
                              href={`/products/${review.product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-auto text-xs text-thunder-dimmed hover:text-foreground inline-flex items-center gap-1"
                            >
                              Voir le produit →
                            </a>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="flex-1 overflow-hidden m-0">
          <ScrollArea className="h-[calc(100vh-9rem)]">
            <div className="p-4 space-y-4 max-w-3xl mx-auto">
              <Card className="bg-card/50">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm">Informations de contact</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Email</Label>
                    <Input
                      value={settingsForm.email}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">WhatsApp</Label>
                    <Input
                      value={settingsForm.whatsapp}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">URL WhatsApp</Label>
                    <Input
                      value={settingsForm.whatsappUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsappUrl: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Instagram</Label>
                    <Input
                      value={settingsForm.instagram}
                      onChange={(e) => setSettingsForm({ ...settingsForm, instagram: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">URL Instagram</Label>
                    <Input
                      value={settingsForm.instagramUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Facebook</Label>
                    <Input
                      value={settingsForm.facebook}
                      onChange={(e) => setSettingsForm({ ...settingsForm, facebook: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">URL Facebook</Label>
                    <Input
                      value={settingsForm.facebookUrl}
                      onChange={(e) => setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card/50">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-sm">Livraison</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Zones gratuites (séparées par des virgules)</Label>
                    <Input
                      value={settingsForm.freeZones}
                      onChange={(e) => setSettingsForm({ ...settingsForm, freeZones: e.target.value })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Frais de livraison (TND)</Label>
                    <Input
                      type="number"
                      value={settingsForm.deliveryFee}
                      onChange={(e) => setSettingsForm({ ...settingsForm, deliveryFee: parseInt(e.target.value) || 8 })}
                      className="h-8 text-sm bg-thunder-surface"
                    />
                  </div>
                </CardContent>
              </Card>

              <Button
                className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                onClick={handleSaveSettings}
                disabled={savingSettings}
              >
                {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings className="h-4 w-4" />}
                Sauvegarder les paramètres
              </Button>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
      )}

      {/* Reel Dialog (Create + Edit) */}
      <Dialog open={reelDialogOpen} onOpenChange={(open) => {
        setReelDialogOpen(open);
        if (!open) setEditingReel(null);
      }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingReel ? 'Modifier le reel' : 'Ajouter un reel'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Titre</Label>
              <Input
                value={reelForm.title}
                onChange={(e) => setReelForm({ ...reelForm, title: e.target.value })}
                className="h-8 text-sm"
                placeholder="Titre du reel"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Type</Label>
              <Select value={reelForm.type} onValueChange={(v) => setReelForm({ ...reelForm, type: v })}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Vidéo</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Média ({reelForm.type === 'video' ? 'Vidéo' : 'Image'}) *</Label>
              <div className="flex gap-2">
                <Input
                  value={reelForm.url}
                  onChange={(e) => setReelForm({ ...reelForm, url: e.target.value })}
                  className="h-8 text-sm"
                  placeholder="URL du média"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept={reelForm.type === 'video' ? 'video/*' : 'image/*'}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const url = await uploadFile(file, 'reels');
                        setReelForm({ ...reelForm, url });
                        toast.success('Fichier uploadé');
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : 'Erreur upload');
                      }
                    }}
                  />
                  <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                    <span><Upload className="h-3.5 w-3.5" /></span>
                  </Button>
                </label>
              </div>
              {reelForm.url && (
                <div className="mt-1.5 rounded-md overflow-hidden border border-border/50">
                  {reelForm.type === 'video' ? (
                    <video src={reelForm.url} className="w-full max-h-32 object-contain bg-black" muted />
                  ) : (
                    <img src={reelForm.url} alt="Aperçu du média" className="w-full max-h-32 object-contain bg-thunder-surface" />
                  )}
                </div>
              )}
            </div>
            {reelForm.type === 'video' && (
              <div className="space-y-1.5">
                <Label className="text-xs">Poster (image miniature)</Label>
                <div className="flex gap-2">
                  <Input
                    value={reelForm.poster}
                    onChange={(e) => setReelForm({ ...reelForm, poster: e.target.value })}
                    className="h-8 text-sm"
                    placeholder="URL de l'image poster (optionnel)"
                  />
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const url = await uploadFile(file, 'reels');
                          setReelForm({ ...reelForm, poster: url });
                          toast.success('Poster uploadé');
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : 'Erreur upload');
                        }
                      }}
                    />
                    <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                      <span><Upload className="h-3.5 w-3.5" /></span>
                    </Button>
                  </label>
                </div>
                {reelForm.poster && (
                  <div className="mt-1.5 rounded-md overflow-hidden border border-border/50">
                    <img src={reelForm.poster} alt="Aperçu du poster" className="w-full max-h-24 object-contain bg-thunder-surface" />
                  </div>
                )}
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">Ordre</Label>
              <Input
                type="number"
                value={reelForm.order}
                onChange={(e) => setReelForm({ ...reelForm, order: parseInt(e.target.value) || 0 })}
                className="h-8 text-sm"
              />
            </div>
            <Button
              className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
              onClick={async () => {
                if (!reelForm.url) {
                  toast.error('Veuillez fournir une URL ou uploader un fichier');
                  return;
                }
                try {
                  if (editingReel) {
                    const res = await fetch(`/api/reels/${editingReel.id}`, {
                      method: 'PUT',
                      headers: getAuthHeaders(),
                      body: JSON.stringify({
                        title: reelForm.title,
                        type: reelForm.type,
                        url: reelForm.url,
                        poster: reelForm.poster || null,
                        order: reelForm.order,
                      }),
                    });
                    if (!checkAuthResponse(res)) return;
                    if (!res.ok) throw new Error();
                    toast.success('Reel modifié');
                  } else {
                    const res = await fetch('/api/reels', {
                      method: 'POST',
                      headers: getAuthHeaders(),
                      body: JSON.stringify(reelForm),
                    });
                    if (!checkAuthResponse(res)) return;
                    if (!res.ok) throw new Error();
                    toast.success('Reel créé');
                  }
                  setReelDialogOpen(false);
                  setEditingReel(null);
                  loadReels();
                } catch {
                  toast.error(editingReel ? 'Erreur lors de la modification' : 'Erreur lors de la création');
                }
              }}
            >
              {editingReel ? (
                <>
                  <Pencil className="h-4 w-4" />
                  Enregistrer les modifications
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Créer le reel
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Modifier le produit' : 'Nouveau produit'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Nom (FR) *</Label>
                <Input
                  value={productForm.name}
                  onChange={(e) => {
                    setProductForm({
                      ...productForm,
                      name: e.target.value,
                      slug: generateSlug(e.target.value),
                    });
                  }}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">الاسم (AR) <span className="text-thunder-dimmed">اختياري</span></Label>
                <Input
                  value={productForm.nameAr}
                  onChange={(e) => setProductForm({ ...productForm, nameAr: e.target.value })}
                  className="h-8 text-sm text-right"
                  dir="rtl"
                  placeholder="اسم المنتج بالعربية"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Slug</Label>
              <Input
                value={productForm.slug}
                onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })}
                className="h-8 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Catégorie *</Label>
                <Select
                  value={productForm.cat}
                  onValueChange={(v) => setProductForm({ ...productForm, cat: v })}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="Choisir" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.filter((c) => c.id !== 'all').map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Prix (TND) *</Label>
                <Input
                  type="number"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Prix original (promo)</Label>
                <Input
                  type="number"
                  value={productForm.originalPrice}
                  onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })}
                  placeholder="Laisser vide si pas de promo"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Stock</Label>
                <Input
                  type="number"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="h-8 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Image principale</Label>
              <div className="flex gap-2">
                <Input
                  value={productForm.img}
                  onChange={(e) => setProductForm({ ...productForm, img: e.target.value })}
                  className="h-8 text-sm flex-1"
                  placeholder="URL ou uploader un fichier"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, 'img');
                      e.target.value = '';
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1"
                    disabled={uploadingField === 'img'}
                    asChild
                  >
                    <span>
                      {uploadingField === 'img' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {uploadingField === 'img' ? '...' : 'Upload'}
                    </span>
                  </Button>
                </label>
              </div>
              {productForm.img && (
                <div className="mt-1 h-16 w-16 rounded-md overflow-hidden border border-border">
                  <img
                    src={productForm.img}
                    alt="Aperçu"
                    className="h-full w-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Badge (FR)</Label>
                <Select
                  value={productForm.badge || 'none'}
                  onValueChange={(v) => setProductForm({ ...productForm, badge: v === 'none' ? '' : v })}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="Aucun" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    <SelectItem value="Populaire">Populaire</SelectItem>
                    <SelectItem value="Nouveau">Nouveau</SelectItem>
                    <SelectItem value="Best-seller">Best-seller</SelectItem>
                    <SelectItem value="Édition limitée">Édition limitée</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">الشارة (AR) <span className="text-thunder-dimmed">اختياري</span></Label>
                <Input
                  value={productForm.badgeAr}
                  onChange={(e) => setProductForm({ ...productForm, badgeAr: e.target.value })}
                  className="h-8 text-sm text-right"
                  dir="rtl"
                  placeholder="مثال: الأكثر شعبية"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Description (FR)</Label>
              <Textarea
                value={productForm.desc}
                onChange={(e) => setProductForm({ ...productForm, desc: e.target.value })}
                rows={3}
                className="text-sm resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">الوصف (AR) <span className="text-thunder-dimmed">اختياري</span></Label>
              <Textarea
                value={productForm.descAr}
                onChange={(e) => setProductForm({ ...productForm, descAr: e.target.value })}
                rows={3}
                className="text-sm resize-none text-right"
                dir="rtl"
                placeholder="وصف المنتج بالعربية"
              />
            </div>

            <Separator />

            {/* Colors */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Couleurs</Label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() =>
                    setProductForm({
                      ...productForm,
                      colors: [...productForm.colors, { colorId: '', name: '', nameAr: '', img: '' }],
                    })
                  }
                >
                  <Plus className="h-3 w-3" />
                  Ajouter
                </Button>
              </div>
              {productForm.colors.map((color, i) => (
                <div key={i} className="flex items-end gap-2">
                  <Input
                    placeholder="ID (ex: rouge)"
                    value={color.colorId}
                    onChange={(e) => {
                      const colors = [...productForm.colors];
                      colors[i] = { ...colors[i], colorId: e.target.value };
                      setProductForm({ ...productForm, colors });
                    }}
                    className="h-8 text-xs"
                  />
                  <Input
                    placeholder="Nom (FR)"
                    value={color.name}
                    onChange={(e) => {
                      const colors = [...productForm.colors];
                      colors[i] = { ...colors[i], name: e.target.value };
                      setProductForm({ ...productForm, colors });
                    }}
                    className="h-8 text-xs"
                  />
                  <Input
                    placeholder="الاسم (AR)"
                    value={color.nameAr}
                    onChange={(e) => {
                      const colors = [...productForm.colors];
                      colors[i] = { ...colors[i], nameAr: e.target.value };
                      setProductForm({ ...productForm, colors });
                    }}
                    className="h-8 text-xs text-right"
                    dir="rtl"
                  />
                  <div className="flex items-center gap-1 flex-1">
                    <Input
                      placeholder="Image URL"
                      value={color.img}
                      onChange={(e) => {
                        const colors = [...productForm.colors];
                        colors[i] = { ...colors[i], img: e.target.value };
                        setProductForm({ ...productForm, colors });
                      }}
                      className="h-8 text-xs flex-1"
                    />
                    <label className="cursor-pointer shrink-0">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file, 'color-img', i);
                          e.target.value = '';
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        disabled={uploadingField === `color-img-${i}`}
                        asChild
                      >
                        <span>
                          {uploadingField === `color-img-${i}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </Button>
                    </label>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-destructive"
                    onClick={() => {
                      const colors = productForm.colors.filter((_, j) => j !== i);
                      setProductForm({ ...productForm, colors });
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <Separator />

            {/* Media */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Médias</Label>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() =>
                    setProductForm({
                      ...productForm,
                      media: [...productForm.media, { type: 'image', url: '', order: productForm.media.length }],
                    })
                  }
                >
                  <Plus className="h-3 w-3" />
                  Ajouter
                </Button>
              </div>
              {productForm.media.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Select
                    value={m.type}
                    onValueChange={(v) => {
                      const media = [...productForm.media];
                      media[i] = { ...media[i], type: v };
                      setProductForm({ ...productForm, media });
                    }}
                  >
                    <SelectTrigger className="h-8 w-24 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="video">Vidéo</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-1 flex-1">
                    <Input
                      placeholder="URL ou uploader"
                      value={m.url}
                      onChange={(e) => {
                        const media = [...productForm.media];
                        media[i] = { ...media[i], url: e.target.value };
                        setProductForm({ ...productForm, media });
                      }}
                      className="h-8 text-xs flex-1"
                    />
                    <label className="cursor-pointer shrink-0">
                      <input
                        type="file"
                        accept={m.type === 'video' ? 'video/*' : 'image/*'}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file, 'media-url', i);
                          e.target.value = '';
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        disabled={uploadingField === `media-url-${i}`}
                        asChild
                      >
                        <span>
                          {uploadingField === `media-url-${i}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : m.type === 'video' ? (
                            <Film className="h-3.5 w-3.5" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </Button>
                    </label>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-destructive"
                    onClick={() => {
                      const media = productForm.media.filter((_, j) => j !== i);
                      setProductForm({ ...productForm, media });
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setProductDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              className="bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1"
              onClick={handleSaveProduct}
              disabled={saving}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {editingProduct ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Category Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">ID *</Label>
              <Input
                value={categoryForm.id}
                onChange={(e) => setCategoryForm({ ...categoryForm, id: e.target.value })}
                className="h-8 text-sm"
                placeholder="ex: keychain"
                disabled={!!editingCategory}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Nom (FR) *</Label>
                <Input
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">الاسم (AR) <span className="text-thunder-dimmed">اختياري</span></Label>
                <Input
                  value={categoryForm.nameAr}
                  onChange={(e) => setCategoryForm({ ...categoryForm, nameAr: e.target.value })}
                  className="h-8 text-sm text-right"
                  dir="rtl"
                  placeholder="اسم الفئة بالعربية"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Icône</Label>
                <Select
                  value={categoryForm.icon}
                  onValueChange={(v) => setCategoryForm({ ...categoryForm, icon: v })}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ICON_OPTIONS.map((icon) => (
                      <SelectItem key={icon} value={icon}>
                        {icon}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Ordre</Label>
                <Input
                  type="number"
                  value={categoryForm.order}
                  onChange={(e) => setCategoryForm({ ...categoryForm, order: parseInt(e.target.value) || 0 })}
                  className="h-8 text-sm"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>
              Annuler
            </Button>
            <Button className="bg-thunder-accent hover:bg-thunder-accent-light text-white" onClick={handleSaveCategory}>
              {editingCategory ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation */}
      <AlertDialog open={!!deleteProductDialog} onOpenChange={() => setDeleteProductDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le produit</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer &quot;{deleteProductDialog?.name}&quot; ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDeleteProduct}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Category Confirmation */}
      <AlertDialog open={!!deleteCategoryDialog} onOpenChange={() => setDeleteCategoryDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la catégorie</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer &quot;{deleteCategoryDialog?.name}&quot; ? Les produits de cette catégorie ne seront pas supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDeleteCategory}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Toaster for notifications */}
    </div>
  );
}
