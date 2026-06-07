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
        const { cart, decreaseStock } = get();
        try {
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
          decreaseStock(item.id, quantity);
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

          // Restore stock for the removed item only
          const newStock = { ...stock };
          newStock[id] = (newStock[id] ?? 10) + item.quantity;
          set({ cart: newCart, stock: newStock });
        }
      },
      updateQuantity: (id, color, quantity, customization) => {
        const { cart, stock } = get();
        const itemKey = `${id}-${color}-${customization || ''}`;
        const item = cart.find((c) => `${c.id}-${c.color}-${c.customization || ''}` === itemKey);
        if (!item) return;
        const diff = quantity - item.quantity;
        set({
          cart: cart.map((c) =>
            `${c.id}-${c.color}-${c.customization || ''}` === itemKey ? { ...c, quantity } : c
          ),
          stock: {
            ...stock,
            [id]: Math.max(0, (stock[id] ?? 10) - diff),
          },
        });
      },
      clearCart: () => {
        const { cart, stock } = get();
        const newStock = { ...stock };
        cart.forEach((item) => {
          newStock[item.id] = (newStock[item.id] ?? 10) + item.quantity;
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
        // Only init if stock is empty or has missing keys
        const needsInit = Object.keys(stockMap).some((key) => !(key in current));
        if (needsInit || Object.keys(current).length === 0) {
          set({ stock: { ...stockMap, ...current } });
        }
      },
      decreaseStock: (id, qty) => {
        const { stock } = get();
        set({
          stock: {
            ...stock,
            [id]: Math.max(0, (stock[id] ?? 10) - qty),
          },
        });
      },
      getStock: (id) => {
        return get().stock[id] ?? 10;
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
