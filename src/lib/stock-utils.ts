// Stock management app utility functions

/**
 * Format millimes to TND display string
 * 45000 → "45.000 TND"
 */
export function formatTND(millimes: number): string {
  if (millimes === 0) return '0.000 TND';
  return (millimes / 1000).toFixed(3) + ' TND';
}

/**
 * Format millimes to TND without the unit
 * 45000 → "45.000"
 */
export function formatTNDValue(millimes: number): string {
  if (millimes === 0) return '0.000';
  return (millimes / 1000).toFixed(3);
}

/**
 * Parse TND input to millimes
 * "45.000" → 45000
 */
export function parseTNDToMillimes(value: string): number {
  const num = parseFloat(value);
  if (isNaN(num)) return 0;
  return Math.round(num * 1000);
}

/**
 * Format date in French locale
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Format date with time in French locale
 */
export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format relative time (e.g., "il y a 2h")
 */
export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const d = new Date(date);
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes}min`;
  if (hours < 24) return `il y a ${hours}h`;
  if (days < 7) return `il y a ${days}j`;
  return formatDate(date);
}

/**
 * Get status color and label for order status
 */
export function getOrderStatusInfo(status: string): { label: string; color: string; bg: string } {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'En attente', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
    confirmed: { label: 'Confirmée', color: 'text-blue-400', bg: 'bg-blue-500/20' },
    shipped: { label: 'Expédiée', color: 'text-purple-400', bg: 'bg-purple-500/20' },
    delivered: { label: 'Livrée', color: 'text-green-400', bg: 'bg-green-500/20' },
    cancelled: { label: 'Annulée', color: 'text-red-400', bg: 'bg-red-500/20' },
  };
  return map[status] || { label: status, color: 'text-gray-400', bg: 'bg-gray-500/20' };
}

/**
 * Get stock status indicator
 */
export function getStockStatus(stock: number): { emoji: string; label: string; color: string } {
  if (stock === 0) return { emoji: '🔴', label: 'Rupture', color: 'text-red-400' };
  if (stock < 3) return { emoji: '🟠', label: 'Stock bas', color: 'text-orange-400' };
  return { emoji: '🟢', label: 'En stock', color: 'text-green-400' };
}

/**
 * Get priority info for production queue
 */
export function getPriorityInfo(priority: string): { label: string; color: string; bg: string } {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    urgent: { label: 'Urgent', color: 'text-red-400', bg: 'bg-red-500/20' },
    high: { label: 'Haute', color: 'text-orange-400', bg: 'bg-orange-500/20' },
    normal: { label: 'Normal', color: 'text-blue-400', bg: 'bg-blue-500/20' },
    low: { label: 'Basse', color: 'text-gray-400', bg: 'bg-gray-500/20' },
  };
  return map[priority] || { label: priority, color: 'text-gray-400', bg: 'bg-gray-500/20' };
}

/**
 * Get machine status info
 */
export function getMachineStatusInfo(status: string): { label: string; color: string; bg: string } {
  const map: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: 'Active', color: 'text-green-400', bg: 'bg-green-500/20' },
    maintenance: { label: 'Maintenance', color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
    inactive: { label: 'Inactive', color: 'text-red-400', bg: 'bg-red-500/20' },
  };
  return map[status] || { label: status, color: 'text-gray-400', bg: 'bg-gray-500/20' };
}

/**
 * Common gadget options for cost calculator
 */
export const GADGET_OPTIONS = [
  { label: 'Aimant néodyme', value: 500 },
  { label: 'Clicker', value: 300 },
  { label: 'Chaîne porte-clé', value: 200 },
  { label: 'Anneau porte-clé', value: 150 },
  { label: 'Insert métallique', value: 400 },
  { label: 'Aucun', value: 0 },
];

/**
 * Filament types
 */
export const FILAMENT_TYPES = ['PLA', 'PETG', 'ABS', 'TPU', 'ASA', 'Autre'];

/**
 * Maintenance types
 */
export const MAINTENANCE_TYPES = ['buse', 'nettoyage', 'calibration', 'plateau', 'autre'];

/**
 * Transaction categories
 */
export const TRANSACTION_CATEGORIES = {
  income: ['vente', 'autre'],
  expense: ['filament', 'electricite', 'packaging', 'gadget', 'machine', 'maintenance', 'livraison', 'autre'],
};

/**
 * Supplier types
 */
export const SUPPLIER_TYPES = ['filament', 'packaging', 'gadgets', 'pieces', 'autre'];

/**
 * Check if user is authenticated for stock app (has valid stock_token cookie)
 * Note: Since the cookie is httpOnly, JS can't read it directly. We rely on
 * a non-httpOnly indicator cookie set alongside the session token.
 */
export function isStockAuthenticated(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.includes('stock_auth=1');
}

/**
 * Login to stock app — sends password, receives cookie
 */
export async function stockLogin(password: string): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    return res.ok && data.success === true;
  } catch {
    return false;
  }
}

/**
 * Logout from stock app — clears cookie
 */
export async function stockLogout(): Promise<void> {
  await fetch('/api/auth/stock', { method: 'DELETE' });
}

/**
 * Get auth headers for stock API calls
 * The httpOnly stock_token cookie is sent automatically by the browser.
 * No client-side secret is needed — the cookie handles authentication.
 *
 * SECURITY: We intentionally do NOT read NEXT_PUBLIC_ADMIN_SECRET here.
 * NEXT_PUBLIC_ variables are embedded in the client JS bundle, exposing
 * the admin password to anyone who inspects browser DevTools.
 * The httpOnly cookie is sufficient for browser-based auth.
 */
function getStockAuthHeaders(): Record<string, string> {
  // Browser requests: the httpOnly stock_token cookie is sent automatically
  // No need to manually read or include any secret
  return {};
}

/**
 * Fetch helper for stock API routes — automatically includes admin auth
 * Use this instead of raw fetch() for any /api/stock/ call
 */
export async function stockFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
    ...getStockAuthHeaders(),
  };

  // Only set Content-Type for non-FormData bodies
  if (options?.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Erreur serveur');
  }

  return data;
}

/**
 * Fetch helper with error handling and admin auth for stock API
 */
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  };

  // Auto-attach admin auth token for stock API routes
  // SECURITY: The httpOnly stock_token cookie is sent automatically by the browser.
  // We do NOT read NEXT_PUBLIC_ADMIN_SECRET (it leaks into client JS bundle).
  // The cookie alone is sufficient for authentication.

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Erreur serveur');
  }

  return data;
}
