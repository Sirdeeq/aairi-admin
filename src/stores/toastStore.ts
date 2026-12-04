import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastState {
  items: ToastItem[];
  push: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  items: [],
  push: (toast) => {
    const id = crypto.randomUUID();
    set({ items: [...get().items, { ...toast, id }] });
    window.setTimeout(() => get().dismiss(id), 4200);
  },
  dismiss: (id) => set({ items: get().items.filter((item) => item.id !== id) }),
}));

export function toast(toast: Omit<ToastItem, 'id'>) {
  useToastStore.getState().push(toast);
}
