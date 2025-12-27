import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getFhevmInstance,
  isFhevmReady,
  resetFhevmInstance,
} from "@/lib/fhevm";
import type { FhevmInstance } from "@zama-fhe/relayer-sdk/web";

interface FhevmContextType {
  instance: FhevmInstance | null;
  isInitialized: boolean;
  isInitializing: boolean;
  error: string | null;
  lastInitMs: number | null;
  retry: () => void;
}

const FhevmContext = createContext<FhevmContextType>({
  instance: null,
  isInitialized: false,
  isInitializing: false,
  error: null,
  lastInitMs: null,
  retry: () => {},
});

export function useFhevmContext() {
  return useContext(FhevmContext);
}

interface FhevmProviderProps {
  children: ReactNode;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timeoutId: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId) window.clearTimeout(timeoutId);
  }) as Promise<T>;
}

function formatInitError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);

  if (message.toLowerCase().includes("timeout")) {
    return "fhEVM init timeout. Pastikan koneksi internet stabil & nonaktifkan ad-blocker/strict privacy.";
  }

  return message || "Failed to initialize fhEVM";
}

const INIT_TIMEOUT_MS = 180_000;

export function FhevmProvider({ children }: FhevmProviderProps) {
  const [instance, setInstance] = useState<FhevmInstance | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastInitMs, setLastInitMs] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    resetFhevmInstance();
    setInstance(null);
    setIsInitialized(false);
    setError(null);
    setLastInitMs(null);
    setAttempt((a) => a + 1);
  };

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (isInitializing) return;

      if (isFhevmReady()) {
        try {
          const inst = await getFhevmInstance();
          if (!mounted) return;
          setInstance(inst);
          setIsInitialized(true);
          setError(null);
        } catch (err) {
          if (!mounted) return;
          setIsInitialized(false);
          setError(formatInitError(err));
        }
        return;
      }

      setIsInitializing(true);
      setError(null);
      setLastInitMs(null);

      const start = performance.now();
      try {
        const inst = await withTimeout(
          getFhevmInstance(),
          INIT_TIMEOUT_MS,
          `fhEVM init timeout (${INIT_TIMEOUT_MS / 1000}s)`
        );

        if (!mounted) return;
        setInstance(inst);
        setIsInitialized(true);
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setInstance(null);
        setIsInitialized(false);
        setError(formatInitError(err));
      } finally {
        if (!mounted) return;
        setIsInitializing(false);
        setLastInitMs(Math.round(performance.now() - start));
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [attempt]);

  const value = useMemo(
    () => ({ instance, isInitialized, isInitializing, error, lastInitMs, retry }),
    [instance, isInitialized, isInitializing, error, lastInitMs]
  );

  return <FhevmContext.Provider value={value}>{children}</FhevmContext.Provider>;
}
