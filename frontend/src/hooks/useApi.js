import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

/**
 * Charge une ressource et expose { data, error, loading, reload }.
 * Un chemin null suspend le chargement. Pendant reload(), les données affichées restent en place.
 */
export function useApi(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ path: null, version: null, data: null, error: null });

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    api
      .get(path, { signal: controller.signal })
      .then((data) => setResult({ path, version, data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ path, version, data: null, error });
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  const isSamePath = result.path === path;
  const loading = Boolean(path) && !(isSamePath && result.version === version);

  return {
    data: isSamePath ? result.data : null,
    error: isSamePath && !loading ? result.error : null,
    loading,
    reload,
  };
}
