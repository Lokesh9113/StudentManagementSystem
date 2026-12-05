import { useState } from 'react';

// Runs an async action while tracking busy state and the last ApiError.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (fn) => {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e);
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const fieldErrors = error?.fieldErrors || {};
  const formError = error && Object.keys(fieldErrors).length === 0 ? error.message : null;
  return { busy, run, error, fieldErrors, formError, clear: () => setError(null) };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
