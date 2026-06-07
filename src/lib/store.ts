import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: number;
  name: string;
  nameAr?: string;
  color: string;
  price: number;
  img: string;
  quantity: number;
  customization?: string;
  packId?: number; // Links pack items to their gift
  isGiftItem?: boolean; // Marks free gift items
}

interface StoreState {
  // Cart
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeFromCart: (id: number, color: string, customization?: string, packId?: number) => void;
  updateQuantity: (id: number, color: string, quantity: number, customization?: string) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getCartCount: () => number;
  getDeliveryFee: (zone: string, freeZones?: string, deliveryFee?: number) => number;

  // Filters
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  sortOrder: string;
  setSortOrder: (order: string) => void;

  // Product detail modal
  selectedProductId: number | null;
  setSelectedProductId: (id: number | null) => void;

  // Cart drawer
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;

  // Mobile sidebar
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;

  // Admin dashboard
  adminOpen: boolean;
  setAdminOpen: (open: boolean) => void;

  // Stock (persisted - initialized from server data)
  stock: Record<number, number>;
  initStock: (stockMap: Record<number, number>) => void;
  decreaseStock: (id: number, qty: number) => void;
  getStock: (id: number) => number;
  resetStock: () => void;
}

const defaultStock: Record<number, number> = {};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Cart
      cart: [],
      addToCart: (item, quantity = 1) => {
        const { cart, decreaseStock, getStock } = get();
        try {
          // Stock check: don't add if insufficient stock (skip for free gifts)
          if (item.price > 0 && !item.isGiftItem) {
            const currentStock = getStock(item.id);
            if (currentStock < quantity) return;
          }

          const itemKey = `${item.id}-${item.color}-${item.customization || ''}`;
          const existing = cart.find((c) => `${c.id}-${c.color}-${c.customization || ''}` === itemKey);
          if (existing) {
            set({
              cart: cart.map((c) =>
                `${c.id}-${c.color}-${c.customization || ''}` === itemKey
                  ? { ...c, quantity: c.quantity + quantity, packId: c.packId ?? item.packId }
                  : c
              ),
            });
          } else {
            set({ cart: [...cart, { ...item, quantity }] });
          }
          // Only decrease stock for real products, not free gifts
          if (item.price > 0 && !item.isGiftItem) {
            decreaseStock(item.id, quantity);
          }
        } catch (err) {
          console.error('Error adding to cart:', err);
        }
      },
      removeFromCart: (id, color, customization, packId) => {
        const { cart, stock } = get();
        const itemKey = `${id}-${color}-${customization || ''}`;
        const item = cart.find((c) => `${c.id}-${c.color}-${c.customization || ''}` === itemKey);
        if (item) {
          // Remove the specific item
          let newCart = cart.filter((c) => `${c.id}-${c.color}-${c.customization || ''}` !== itemKey);
          const removedPackId = packId || item.packId;

          // If the removed item was part of a pack:
          // - Only remove the FREE GIFT (price 0) with the same packId
          // - Keep the other paid pack items in the cart
          if (removedPackId) {
            newCart = newCart.filter((c) => !(c.packId === removedPackId && c.price === 0));
          }

          // Safety: remove any orphaned free gifts (price 0) whose packId has no paid items left
          newCart = newCart.filter((c) => {
            if (c.price === 0 && c.packId) {
              const hasPackItem = newCart.some(other => other.packId === c.packId && other.price > 0);
              return hasPackItem;
            }
            return true;
          });

          // Restore stock for the removed item only (skip free gifts and unknown IDs)
          const newStock = { ...stock };
          if (id in newStock && !item.isGiftItem) {
            newStock[id] = (newStock[id] ?? 0) + item.quantity;
          }
          set({ cart: newCart, stock: newStock });
        }
      },
      updateQuantity: (id, color, quantity, customization) => {
        const { cart, stock } = get();
        const itemKey = `${id}-${color}-${customization || ''}`;
        const item = cart.find((c) => `${c.id}-${c.color}-${c.customization || ''}` === itemKey);
        if (!item) return;
        // If quantity is 0 or less, remove the item instead
        if (quantity <= 0) {
          get().removeFromCart(id, color, customization || undefined, item.packId);
          return;
        }
        const diff = quantity - item.quantity;
        set({
          cart: cart.map((c) =>
            `${c.id}-${c.color}-${c.customization || ''}` === itemKey ? { ...c, quantity } : c
          ),
          stock: id in stock ? {
            ...stock,
            [id]: Math.max(0, (stock[id] ?? 0) - diff),
          } : stock,
        });
      },
      clearCart: () => {
        const { cart, stock } = get();
        const newStock = { ...stock };
        // Only restore stock for real products that exist in stock map
        cart.forEach((item) => {
          if (item.id in newStock && !item.isGiftItem && item.price > 0) {
            newStock[item.id] = (newStock[item.id] ?? 0) + item.quantity;
          }
        });
        set({ cart: [], stock: newStock });
      },
      getCartTotal: () => {
        return get().cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },
      getCartCount: () => {
        return get().cart.reduce((sum, item) => sum + item.quantity, 0);
      },
      getDeliveryFee: (zone: string, freeZones?: string, deliveryFee?: number) => {
        if (!zone) return 0;
        const freeZoneList = freeZones ? freeZones.split(',').map((z) => z.trim()) : ['Nabeul Centre', 'Soliman', 'Grombalia'];
        if (freeZoneList.includes(zone)) {
          return 0;
        }
        return deliveryFee ?? 8;
      },

      // Filters
      selectedCategory: 'all',
      setSelectedCategory: (cat) => set({ selectedCategory: cat }),
      searchQuery: '',
      setSearchQuery: (q) => set({ searchQuery: q }),
      sortOrder: 'default',
      setSortOrder: (order) => set({ sortOrder: order }),

      // Product detail modal
      selectedProductId: null,
      setSelectedProductId: (id) => set({ selectedProductId: id }),

      // Cart drawer
      cartOpen: false,
      setCartOpen: (open) => set({ cartOpen: open }),

      // Mobile sidebar
      mobileSidebarOpen: false,
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),

      // Admin dashboard
      adminOpen: false,
      setAdminOpen: (open) => set({ adminOpen: open }),

      // Stock
      stock: defaultStock,
      initStock: (stockMap) => {
        const current = get().stock;
        const cart = get().cart;
        // Always re-init from server data, adjusting for items currently in cart
        const adjustedStock = { ...stockMap };
        cart.forEach((item) => {
          if (item.id in adjustedStock && !item.isGiftItem && item.price > 0) {
            adjustedStock[item.id] = Math.max(0, adjustedStock[item.id] - item.quantity);
          }
        });
        set({ stock: adjustedStock });
      },
      decreaseStock: (id, qty) => {
        const { stock } = get();
        if (!(id in stock)) return; // Skip unknown product IDs
        set({
          stock: {
            ...stock,
            [id]: Math.max(0, stock[id] - qty),
          },
        });
      },
      getStock: (id) => {
        return get().stock[id] ?? 0;
      },
      resetStock: () => set({ stock: defaultStock }),
    }),
    {
      name: 'thunder3d-store',
      partialize: (state) => ({
        cart: state.cart,
        stock: state.stock,
      }),
    }
  )
);
