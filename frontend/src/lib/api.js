import { useNetwork } from '../stores/network';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
// Large, car le serveur gratuit de Render peut mettre environ une minute à se réveiller.
const TIMEOUT_MS = 90_000;
const TOKEN_KEY = 'eventcheck.token';

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

let memoryToken = null;

export const tokenStorage = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return memoryToken;
    }
  },
  set(token) {
    memoryToken = token;
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Stockage bloqué par le navigateur : la session vit en mémoire.
    }
  },
};

export class ApiError extends Error {
  constructor(status, code, message, details = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function readError(response) {
  const body = await response.json().catch(() => null);
  const error = body?.error;
  return new ApiError(
    response.status,
    error?.code ?? 'INCONNU',
    error?.message ?? 'Le serveur a répondu de façon inattendue. Réessayez.',
    error?.details,
  );
}

async function request(method, path, { body, signal } = {}) {
  const token = tokenStorage.get();
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const done = useNetwork.getState().start();
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await readError(response);
      if (response.status === 401 && token) onUnauthorized();
      throw error;
    }
    return response.status === 204 ? null : await response.json();
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    throw new ApiError(
      0,
      'RESEAU',
      'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.',
    );
  } finally {
    done();
  }
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body) => request('POST', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  delete: (path) => request('DELETE', path),
};
