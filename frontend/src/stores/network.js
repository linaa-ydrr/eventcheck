import { create } from 'zustand';

const SLOW_AFTER_MS = 4000;

/** Détecte une requête qui dure : c'est le signe que Render réveille le serveur gratuit. */
export const useNetwork = create((set) => ({
  slowRequests: 0,
  start() {
    let isSlow = false;
    const timer = setTimeout(() => {
      isSlow = true;
      set((state) => ({ slowRequests: state.slowRequests + 1 }));
    }, SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      if (isSlow) set((state) => ({ slowRequests: state.slowRequests - 1 }));
    };
  },
}));
