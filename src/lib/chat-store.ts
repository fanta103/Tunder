import { create } from 'zustand';

export interface SimilarProductRequest {
  slug: string;
  name: string;
  nameAr?: string | null;
}

interface ChatStoreState {
  isOpen: boolean;
  pendingSimilar: SimilarProductRequest | null;
  setOpen: (open: boolean) => void;
  openWithSimilar: (product: SimilarProductRequest) => void;
  clearPending: () => void;
}

export const useChatStore = create<ChatStoreState>((set) => ({
  isOpen: false,
  pendingSimilar: null,
  setOpen: (open) => set({ isOpen: open }),
  openWithSimilar: (product) => set({ isOpen: true, pendingSimilar: product }),
  clearPending: () => set({ pendingSimilar: null }),
}));
