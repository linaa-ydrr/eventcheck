import { create } from 'zustand';

let nextId = 1;

export const useToasts = create((set, get) => ({
  toasts: [],
  show(message, tone = 'ok') {
    const id = nextId++;
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, message, tone }] }));
    setTimeout(() => get().dismiss(id), 5000);
  },
  dismiss(id) {
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
  },
}));

export const toast = {
  success: (message) => useToasts.getState().show(message, 'ok'),
  error: (message) => useToasts.getState().show(message, 'stop'),
};
