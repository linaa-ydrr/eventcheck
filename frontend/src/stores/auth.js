import { create } from 'zustand';
import { api, setUnauthorizedHandler, tokenStorage } from '../lib/api';
import { toast } from './toasts';

/** status : 'loading' (vérification en cours), 'ready' ou 'error' (serveur injoignable). */
export const useAuth = create((set) => {
  const open = async (path, body) => {
    const { access_token: token, user } = await api.post(path, body);
    tokenStorage.set(token);
    set({ user, status: 'ready' });
    return user;
  };

  return {
    user: null,
    status: tokenStorage.get() ? 'loading' : 'ready',

    login: (credentials) => open('/auth/login', credentials),
    register: (data) => open('/auth/register', data),
    setUser: (user) => set({ user }),

    logout() {
      tokenStorage.set(null);
      set({ user: null, status: 'ready' });
    },

    async restoreSession() {
      if (!tokenStorage.get()) return;
      set({ status: 'loading' });
      try {
        set({ user: await api.get('/auth/me'), status: 'ready' });
      } catch (error) {
        if (error.status !== 401) set({ status: 'error' });
      }
    },
  };
});

setUnauthorizedHandler(() => {
  useAuth.getState().logout();
  toast.error('Votre session a expiré. Reconnectez-vous.');
});
