import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { products, DELIVERY_FEE } from './data';

export interface CartItem {
  id: number;
  name: string;
  color: string;
  price: number;
  img: string;
  quantity: number;
}

interface StoreState {
  // Cart
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>) => void;
  removeFromCart: (id: number, color: string) => void;
  updateQuantity: (id: number, color: string, quantity: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getCartCount: () => number;
  getDeliveryFee: (zone: string) => number;
  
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
  
  // Stock (persisted)
  stock: Record<number, number>;
  decreaseStock: (id: number, qty: number) => void;
  getStock: (id: number) => number;
  resetStock: () => void;
}

const initialStock: Record<number, number> = {};
products.forEach((p) => {
  initialStock[p.id] = p.stock ?? 10;
});

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Cart
      cart: [],
      addToCart: (item) => {
        const { cart, decreaseStock } = get();
        const existing = cart.find((c) => c.id === item.id && c.color === item.color);
        if (existing) {
          set({
            cart: cart.map((c) =>
              c.id === item.id && c.color === item.color
                ? { ...c, quantity: c.quantity + 1 }
                : c
            ),
          });
        } else {
          set({ cart: [...cart, { ...item, quantity: 1 }] });
        }
        decreaseStock(item.id, 1);
      },
      removeFromCart: (id, color) => {
        const { cart, stock } = get();
        const item = cart.find((c) => c.id === id && c.color === color);
        if (item) {
          set({
            cart: cart.filter((c) => !(c.id === id && c.color === color)),
            stock: {
              ...stock,
              [id]: (stock[id] ?? 10) + item.quantity,
            },
          });
        }
      },
      updateQuantity: (id, color, quantity) => {
        const { cart, stock } = get();
        const item = cart.find((c) => c.id === id && c.color === color);
        if (!item) return;
        const diff = quantity - item.quantity;
        set({
          cart: cart.map((c) =>
            c.id === id && c.color === color ? { ...c, quantity } : c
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
      getDeliveryFee: (zone: string) => {
        if (!zone) return 0;
        if (zone === 'Nabeul Centre' || zone === 'Soliman' || zone === 'Grombalia') {
          return 0;
        }
        return DELIVERY_FEE;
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
      
      // Stock
      stock: initialStock,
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
      resetStock: () => set({ stock: initialStock }),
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
