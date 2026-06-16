'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

// Types matching the API responses
export interface ProductColorDB {
  id: number;
  productId: number;
  colorId: string;
  name: string;
  nameAr: string | null;
  img: string;
}

export interface ProductMediaDB {
  id: number;
  productId: number;
  type: string;
  url: string;
  order: number;
}

export interface ProductWithRelations {
  id: number;
  name: string;
  nameAr: string | null;
  slug: string;
  cat: string;
  price: number;
  originalPrice: number | null;
  img: string;
  badge: string | null;
  badgeAr: string | null;
  desc?: string;       // Optional: not included in slim mode
  descAr?: string | null;  // Optional: not included in slim mode
  stock: number;
  order: number;       // Sort order within category
  isGift: boolean;     // Whether this product is a free gift
  personalizable: boolean;  // Whether this product supports name personalization
  createdAt?: string;  // Optional: not included in slim mode
  updatedAt?: string;  // Optional: not included in slim mode
  colors: ProductColorDB[];
  media?: ProductMediaDB[];  // Optional: not included in slim mode
}

export interface CategoryDB {
  id: string;
  name: string;
  nameAr: string | null;
  icon: string;
  order: number;
}

export interface DeliveryZoneDB {
  id: number;
  name: string;
  type: string;
  order: number;
}

export interface ReelDB {
  id: number;
  title: string;
  type: string;
  url: string;
  poster: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettingDB {
  id: number;
  email: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  whatsappUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  freeZones: string;
  deliveryFee: number;
}

export interface SiteData {
  products: ProductWithRelations[];
  categories: CategoryDB[];
  deliveryZones: DeliveryZoneDB[];
  reels: ReelDB[];
  settings: SiteSettingDB | null;
  /** Global loading: true while ANY query is still pending */
  isLoading: boolean;
  /** Products + Categories loading only — use this for ProductGrid/Sidebar to avoid waiting for unrelated queries */
  isProductsLoading: boolean;
  refetch: () => void;
}

async function fetchJSON<T>(url: string, headers?: HeadersInit): Promise<T> {
  const res = await fetch(url, headers ? { headers } : undefined);
  if (!res.ok) throw new Error(`Failed to fetch ${url}`);
  return res.json();
}

/**
 * Get the auth token for admin API calls.
 * Reads from the non-httpOnly `stock_auth` indicator cookie + the
 * signed `stock_token` cookie. For admin-only endpoints we send the
 * signed token via the Authorization header.
 */
function getAuthToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)stock_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function useSiteData(options?: { admin?: boolean }): SiteData {
  const queryClient = useQueryClient();
  const isAdmin = options?.admin === true;

  // Admin mode: fetch from /api/products/admin (returns full stock count)
  // Public mode: fetch from /api/products?slim=1 (stock capped at 4)
  const productsQuery = useQuery({
    queryKey: isAdmin ? ['products', 'admin'] : ['products'],
    queryFn: () => {
      if (isAdmin) {
        const token = getAuthToken();
        return fetchJSON<ProductWithRelations[]>(
          '/api/products/admin',
          token ? { Authorization: `Bearer ${token}` } : undefined
        );
      }
      return fetchJSON<ProductWithRelations[]>('/api/products?slim=1');
    },
    staleTime: 1000 * 60 * 1,
    refetchOnWindowFocus: true,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchJSON<CategoryDB[]>('/api/categories'),
    staleTime: 1000 * 60 * 1,
    refetchOnWindowFocus: true,
  });

  const deliveryZonesQuery = useQuery({
    queryKey: ['delivery-zones'],
    queryFn: () => fetchJSON<DeliveryZoneDB[]>('/api/delivery-zones'),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  const reelsQuery = useQuery({
    queryKey: ['reels'],
    queryFn: () => fetchJSON<ReelDB[]>('/api/reels'),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  const settingsQuery = useQuery({
    queryKey: ['settings'],
    queryFn: () => fetchJSON<SiteSettingDB>('/api/settings'),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  // Global loading — true while ANY query is pending
  const isLoading = productsQuery.isLoading || categoriesQuery.isLoading || deliveryZonesQuery.isLoading || reelsQuery.isLoading || settingsQuery.isLoading;

  // Products + Categories loading only — use for ProductGrid/Sidebar
  // With server hydration, this will be false immediately (data pre-populated from server)
  const isProductsLoading = productsQuery.isLoading || categoriesQuery.isLoading;

  const refetch = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    queryClient.invalidateQueries({ queryKey: ['delivery-zones'] });
    queryClient.invalidateQueries({ queryKey: ['reels'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
  };

  return {
    products: productsQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    deliveryZones: deliveryZonesQuery.data ?? [],
    reels: reelsQuery.data ?? [],
    settings: settingsQuery.data ?? null,
    isLoading,
    isProductsLoading,
    refetch,
  };
}
