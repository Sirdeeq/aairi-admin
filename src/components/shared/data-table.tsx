import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import type { LucideIcon } from 'lucide-react';

export interface DataTableColumn<T> {
  id: string;
  header: string;
  sortable?: boolean;
  className?: string;
  cell: (row: T) => ReactNode;
}

export interface DataTableAction<T> {
  label: string;
  onSelect: (row: T) => void;
  disabled?: (row: T) => boolean;
  danger?: boolean;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowId: (row: T) => number;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (column: string) => void;
  search: string;
  onSearch: (value: string) => void;
  onClearSearch?: () => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  toolbar?: ReactNode;
  selected?: number[];
  onToggle?: (id: number) => void;
  onTogglePage?: (ids: number[]) => void;
  bulkBar?: ReactNode;
  actions?: DataTableAction<T>[];
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowId,
  total,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  sortBy,
  sortOrder,
  onSort,
  search,
  onSearch,
  onClearSearch,
  searchPlaceholder = 'Search',
  filters,
  toolbar,
  selected,
  onToggle,
  onTogglePage,
  bulkBar,
  actions,
  loading,
  error,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
}: DataTableProps<T>) {
  const ids = rows.map(rowId);
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const selectable = Boolean(onToggle);
  const allOnPage = selectable && ids.length > 0 && ids.every((id) => selected?.includes(id));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[16rem] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="pl-9 pr-9"
          />
          {search ? (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-fg"
              onClick={onClearSearch}
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        {filters}
        {toolbar}
      </div>

      {selected && selected.length > 0 && bulkBar ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-hover/40 px-3 py-2 text-sm">
          <span className="font-medium">{selected.length} selected</span>
          {bulkBar}
        </div>
      ) : null}

      {error ? <ErrorState description="Unable to load these records." onRetry={onRetry} /> : null}

      {!error && !loading && rows.length === 0 ? (
        <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
      ) : null}

      {(loading || rows.length > 0) && !error ? (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-surface">
              <TableRow>
                {selectable ? (
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allOnPage}
                      onCheckedChange={() => onTogglePage?.(ids)}
                      aria-label="Select page"
                    />
                  </TableHead>
                ) : null}
                {columns.map((column) => (
                  <TableHead key={column.id} className={column.className}>
                    {column.sortable && onSort ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 uppercase tracking-wide"
                        onClick={() => onSort(column.id)}
                      >
                        {column.header}
                        {sortBy === column.id ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </TableHead>
                ))}
                {actions?.length ? <TableHead className="w-16 text-right">Actions</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && rows.length === 0
                ? Array.from({ length: 6 }).map((_, index) => (
                    <TableRow key={`sk-${index}`}>
                      <TableCell colSpan={columns.length + (selectable ? 1 : 0) + (actions?.length ? 1 : 0)}>
                        <div className="h-4 w-2/3 animate-pulse rounded bg-hover" />
                      </TableCell>
                    </TableRow>
                  ))
                : rows.map((row) => {
                    const id = rowId(row);
                    return (
                      <TableRow key={id}>
                        {selectable ? (
                          <TableCell>
                            <Checkbox
                              checked={selected?.includes(id)}
                              onCheckedChange={() => onToggle?.(id)}
                              aria-label={`Select ${id}`}
                            />
                          </TableCell>
                        ) : null}
                        {columns.map((column) => (
                          <TableCell key={column.id} className={column.className}>
                            {column.cell(row)}
                          </TableCell>
                        ))}
                        {actions?.length ? (
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button type="button" size="icon" variant="ghost" aria-label="Row actions">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {actions.map((action) => (
                                  <DropdownMenuItem
                                    key={action.label}
                                    disabled={action.disabled?.(row)}
                                    className={action.danger ? 'text-error' : undefined}
                                    onSelect={() => action.onSelect(row)}
                                  >
                                    {action.label}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3 py-2 text-sm text-fg-secondary">
            <p>
              Showing {start}–{end} of {total} records
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Select value={String(pageSize)} onChange={(e) => onPageSizeChange(Number(e.target.value))} className="w-24">
                {[10, 25, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </Select>
              <span>
                Page {page} of {totalPages}
              </span>
              <Button type="button" size="icon" variant="outline" disabled={page <= 1} onClick={() => onPageChange(1)} aria-label="First page">
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button type="button" size="icon" variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => onPageChange(totalPages)}
                aria-label="Last page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
