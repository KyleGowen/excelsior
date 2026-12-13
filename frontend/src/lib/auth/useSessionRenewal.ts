import { useCallback, useEffect, useRef } from 'react';
import { renewSession } from '../api/auth';

const RENEWAL_INTERVAL_MS = 60_000;
const RETRY_INTERVAL_MS = 15_000;
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove', 'click'] as const;

export function useSessionRenewal(userId: string | undefined) {
  const pendingRenewal = useRef<AbortController | null>(null);
  const accountChanges = useRef(0);

  useEffect(() => {
    if (!userId) return;

    const listeners = new AbortController();
    let nextRenewalAt = 0;

    function onActivity(event: Event) {
      if (!event.isTrusted || document.visibilityState !== 'visible') return;
      if (accountChanges.current || pendingRenewal.current || performance.now() < nextRenewalAt) return;

      const request = new AbortController();
      pendingRenewal.current = request;
      nextRenewalAt = performance.now() + RENEWAL_INTERVAL_MS;
      void renewSession(request.signal)
        .catch(() => {
          nextRenewalAt = performance.now() + RETRY_INTERVAL_MS;
        })
        .finally(() => {
          if (pendingRenewal.current === request) pendingRenewal.current = null;
        });
    }

    for (const event of ACTIVITY_EVENTS) {
      document.addEventListener(event, onActivity, { capture: true, passive: true, signal: listeners.signal });
    }

    return () => {
      listeners.abort();
      pendingRenewal.current?.abort();
    };
  }, [userId]);

  return useCallback(async <T,>(changeAccount: () => Promise<T>): Promise<T> => {
    // An earlier renewal response must not overwrite the cookie set by an account change.
    accountChanges.current += 1;
    pendingRenewal.current?.abort();
    try {
      return await changeAccount();
    } finally {
      accountChanges.current -= 1;
    }
  }, []);
}
