import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiRequest, getApiBaseUrl } from '@/services/api/client';

export type SortOrder = 'asc' | 'desc';

export interface TableList<T> {
  items?: T[];
  records?: T[];
  total?: number;
  totalRecords?: number;
  page?: number;
  currentPage?: number;
  pageSize?: number;
  totalPages?: number;
}

export function useDebouncedValue<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useAdminTable<T>(options: {
  queryKey: string;
  path: string;
  filters?: Record<string, string>;
  defaultSort?: string;
  defaultOrder?: SortOrder;
  defaultPageSize?: number;
  enabled?: boolean;
  wrapItems?: (data: unknown) => T[];
  wrapTotal?: (data: unknown) => number;
}) {
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(options.defaultPageSize || 25);
  const [sortBy, setSortBy] = useState(options.defaultSort || 'created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>(options.defaultOrder || 'desc');
  const [selected, setSelected] = useState<number[]>([]);
  const filters = options.filters || {};

  useEffect(() => {
    setPage(1);
  }, [search, pageSize, sortBy, sortOrder, JSON.stringify(filters)]);

  const params = useMemo(() => {
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    query.set('page', String(page));
    query.set('pageSize', String(pageSize));
    query.set('sortBy', sortBy);
    query.set('sortOrder', sortOrder);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return query.toString();
  }, [search, page, pageSize, sortBy, sortOrder, filters]);

  const query = useQuery({
    queryKey: [options.queryKey, params],
    queryFn: () => apiRequest<TableList<T> & Record<string, unknown>>(`${options.path}?${params}`),
    placeholderData: keepPreviousData,
    enabled: options.enabled !== false,
  });

  const data = query.data;
  const items = options.wrapItems
    ? options.wrapItems(data)
    : ((data?.items || data?.records || []) as T[]);
  const total = options.wrapTotal ? options.wrapTotal(data) : Number(data?.totalRecords ?? data?.total ?? items.length);
  const totalPages = Math.max(1, Number(data?.totalPages) || Math.ceil(total / pageSize) || 1);

  function toggleSort(column: string) {
    if (sortBy === column) {
      setSortOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortBy(column);
    setSortOrder('asc');
  }

  function toggle(id: number) {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  function togglePage(ids: number[]) {
    const allOn = ids.every((id) => selected.includes(id));
    setSelected((current) => (allOn ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]));
  }

  function clearSearch() {
    setSearchInput('');
  }

  return {
    searchInput,
    setSearchInput,
    clearSearch,
    search,
    page,
    setPage,
    pageSize,
    setPageSize,
    sortBy,
    sortOrder,
    toggleSort,
    selected,
    setSelected,
    toggle,
    togglePage,
    items,
    total,
    totalPages,
    query,
    params,
  };
}

export async function downloadCsv(path: string, filename: string) {
  const response = await fetch(`${getApiBaseUrl()}${path}`, { credentials: 'include' });
  if (!response.ok) {
    throw new Error('Export failed');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
