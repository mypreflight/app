import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function storageKey(flightId: string): string {
  return `manifest-version-seen:${flightId}`;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function seenVersion(flightId: string): string | null {
  try {
    return window.localStorage.getItem(storageKey(flightId));
  } catch {
    return null;
  }
}

export type ManifestVersionNotice = {
  shown: boolean;
  dismiss: () => void;
};

export function useManifestVersionNotice(flightId: string, issuedAt: string): ManifestVersionNotice {
  const seen = useSyncExternalStore(
    subscribe,
    () => seenVersion(flightId),
    () => issuedAt,
  );

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(storageKey(flightId), issuedAt);
    } catch (error) {
      console.warn(`Error setting localStorage key “${storageKey(flightId)}”:`, error);
    }

    for (const listener of listeners) {
      listener();
    }
  }, [flightId, issuedAt]);

  return { shown: seen !== issuedAt, dismiss };
}
