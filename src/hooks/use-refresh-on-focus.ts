import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

interface RefreshableQuery {
  isStale: boolean;
  refetch: () => unknown;
}

/**
 * Background-refetches a query when its screen regains focus, but only if the
 * cached data has outlived STALE_TIME_MS - traversing screens inside the
 * fresh window costs zero REST calls. The first focus is skipped because
 * useQuery already handles the mount fetch itself, and refetches here never
 * unmount the rendered data, so there is no spinner.
 */
export function useRefreshOnFocus(query: RefreshableQuery): void {
  const isFirstFocus = useRef(true);
  const queryRef = useRef(query);
  queryRef.current = query;

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      if (queryRef.current.isStale) {
        queryRef.current.refetch();
      }
    }, [])
  );
}
