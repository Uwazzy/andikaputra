import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { Barbershop } from '../types';

interface CompareContextValue {
  compareList: Barbershop[];
  toggleCompare: (shop: Barbershop) => void;
  removeCompare: (id: number) => void;
  clearCompare: () => void;
  isInCompare: (id: number) => boolean;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareList, setCompareList] = useState<Barbershop[]>([]);

  const toggleCompare = useCallback((shop: Barbershop) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === shop.id);
      if (exists) {
        return prev.filter((p) => p.id !== shop.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), shop];
      }
      return [...prev, shop];
    });
  }, []);

  const removeCompare = useCallback((id: number) => {
    setCompareList((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareList([]);
  }, []);

  const isInCompare = useCallback(
    (id: number) => compareList.some((p) => p.id === id),
    [compareList]
  );

  return (
    <CompareContext.Provider
      value={{ compareList, toggleCompare, removeCompare, clearCompare, isInCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
