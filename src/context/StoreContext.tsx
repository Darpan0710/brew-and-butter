import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type {
  BootstrapPayload,
  GalleryImage,
  MenuCategory,
  MenuItem,
  SiteContent,
  StoreSettings,
} from '../types';

const CACHE_KEY = 'brew_and_butter_bootstrap_cache_v1';

interface StoreContextValue {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  siteContent: SiteContent | null;
  settings: StoreSettings | null;
  gallery: GalleryImage[];
  loading: boolean;
  error: string | null;
  usingCachedData: boolean;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BootstrapPayload | null>(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? (JSON.parse(raw) as BootstrapPayload) : null;
    } catch {
      return null;
    }
  });
  const hasDataRef = useRef(Boolean(data));
  const [loading, setLoading] = useState(!data);
  const [error, setError] = useState<string | null>(null);
  const [usingCachedData, setUsingCachedData] = useState(false);

  const refreshStore = useCallback(async () => {
    try {
      setError(null);
      const fresh = await api.getBootstrap();
      hasDataRef.current = true;
      setData(fresh);
      setUsingCachedData(false);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
      } catch {
        // Storage quota ignored gracefully
      }
    } catch (err) {
      if (hasDataRef.current) {
        setUsingCachedData(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load café menu.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        categories: data?.categories || [],
        menuItems: data?.menuItems || [],
        siteContent: data?.siteContent || null,
        settings: data?.settings || null,
        gallery: data?.gallery || [],
        loading,
        error,
        usingCachedData,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
