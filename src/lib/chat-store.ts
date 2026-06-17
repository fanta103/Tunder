import { create } from 'zustand';

export interface SimilarProductRequest {
  slug: string;
  name: string;
  nameAr?: string | null;
  requestId: number;
}

interface ChatStoreState {
  isOpen: boolean;
  pendingSimilar: SimilarProductRequest | null;
  processedSimilarRequestId: number;
  setOpen: (open: boolean) => void;
  openWithSimilar: (product: Omit<SimilarProductRequest, 'requestId'>) => void;
  markSimilarProcessed: (requestId: number) => void;
  clearPending: () => void;
}

let similarRequestCounter = 0;

export const useChatStore = create<ChatStoreState>((set) => ({
  isOpen: false,
  pendingSimilar: null,
  processedSimilarRequestId: 0,
  setOpen: (open) => set({ isOpen: open }),
  openWithSimilar: (product) =>
    set({
      isOpen: true,
      pendingSimilar: { ...product, requestId: ++similarRequestCounter },
    }),
  markSimilarProcessed: (requestId) =>
    set({ processedSimilarRequestId: requestId, pendingSimilar: null }),
  clearPending: () => set({ pendingSimilar: null }),
}));
