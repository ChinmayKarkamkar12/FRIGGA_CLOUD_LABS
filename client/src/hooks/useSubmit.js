import { useState } from 'react';

/** Runs an action once at a time and keeps its error for the form to show. */
export function useSubmit(action) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function submit(...args) {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await action(...args);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return { submit, submitting, error, fieldErrors: error?.details ?? {} };
}
