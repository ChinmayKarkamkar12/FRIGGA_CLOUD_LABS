import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const EMPTY = { path: null, data: null, error: null };

/** Loads `path`, and loads again whenever it changes or `reload` is called. */
export function useApi(path) {
  const [result, setResult] = useState(EMPTY);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignores an answer that arrives after the person has moved on.
    let current = true;
    api.get(path).then(
      (data) => current && setResult({ path, data, error: null }),
      (error) => current && setResult({ path, data: null, error }),
    );
    return () => {
      current = false;
    };
  }, [path, attempt]);

  const reload = useCallback(() => {
    setResult(EMPTY);
    setAttempt((count) => count + 1);
  }, []);

  const setData = useCallback((data) => setResult({ path, data, error: null }), [path]);

  const loading = result.path !== path;
  return {
    data: loading ? null : result.data,
    error: loading ? null : result.error,
    loading,
    reload,
    setData,
  };
}
