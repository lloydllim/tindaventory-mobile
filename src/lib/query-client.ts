import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

/**
 * How long fetched data counts as fresh. Any screen focus/mount inside this
 * window renders straight from cache with zero REST calls; after it, the
 * cached data still renders instantly while a background refetch updates it
 * (stale-while-revalidate). Pull-to-refresh always forces a real fetch.
 */
export const STALE_TIME_MS = 60 * 1000;

/**
 * How long cached data survives on disk before eviction. Query gcTime must
 * be >= the persister's maxAge, otherwise restored entries are garbage
 * collected before they can render.
 */
const CACHE_TIME_MS = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      gcTime: CACHE_TIME_MS,
      retry: 1,
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'tindaventory-query-cache',
  throttleTime: 1000,
});

export const persistOptions = { persister: queryPersister, maxAge: CACHE_TIME_MS };

/**
 * Wipes both the in-memory cache and its on-disk copy. Called on logout so
 * one account's tenant data never flashes on screen for the next login on a
 * shared device.
 */
export async function clearPersistedQueryCache(): Promise<void> {
  queryClient.clear();
  await queryPersister.removeClient();
}

/**
 * Central query-key registry. Detail keys extend their list key so
 * `invalidateQueries({ queryKey: queryKeys.products })` covers the list and
 * every cached detail in one call.
 */
export const queryKeys = {
  products: ['products'] as const,
  product: (id: string) => ['products', id] as const,
  stockMovements: ['stock-movements'] as const,
  stockMovement: (id: string) => ['stock-movements', id] as const,
  sales: ['sales'] as const,
  sale: (id: string) => ['sales', id] as const,
  customers: ['customers'] as const,
  staff: ['staff'] as const,
  staffMember: (id: string) => ['staff', id] as const,
};
