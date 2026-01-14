/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Options for pagination.
 */
export interface PaginationOptions {
  /** The number of items to include on each page. */
  pageSize?: number;
  /** The 0-based index of the page to return. */
  pageIdx?: number;
}

/**
 * The result of a pagination operation.
 *
 * @template Item The type of the items being paginated.
 */
export interface PaginationResult<Item> {
  /** The items on the current page. */
  items: readonly Item[];
  /** The 0-based index of the current page. */
  currentPage: number;
  /** The total number of pages. */
  totalPages: number;
  /** Whether there is a next page. */
  hasNextPage: boolean;
  /** Whether there is a previous page. */
  hasPreviousPage: boolean;
  /** The 0-based index of the first item on the page. */
  startIndex: number;
  /** The 0-based index of the last item on the page. */
  endIndex: number;
  /** Whether the requested page index was invalid. */
  invalidPage: boolean;
}

const DEFAULT_PAGE_SIZE = 20;

/**
 * Paginates an array of items.
 *
 * @template Item The type of the items to paginate.
 * @param items The array of items to paginate.
 * @param options The pagination options.
 * @returns A `PaginationResult` object.
 */
export function paginate<Item>(
  items: readonly Item[],
  options?: PaginationOptions,
): PaginationResult<Item> {
  const total = items.length;

  if (!options || noPaginationOptions(options)) {
    return {
      items,
      currentPage: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      startIndex: 0,
      endIndex: total,
      invalidPage: false,
    };
  }

  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const {currentPage, invalidPage} = resolvePageIndex(
    options.pageIdx,
    totalPages,
  );

  const startIndex = currentPage * pageSize;
  const pageItems = items.slice(startIndex, startIndex + pageSize);
  const endIndex = startIndex + pageItems.length;

  return {
    items: pageItems,
    currentPage,
    totalPages,
    hasNextPage: currentPage < totalPages - 1,
    hasPreviousPage: currentPage > 0,
    startIndex,
    endIndex,
    invalidPage,
  };
}

function noPaginationOptions(options: PaginationOptions): boolean {
  return options.pageSize === undefined && options.pageIdx === undefined;
}

function resolvePageIndex(
  pageIdx: number | undefined,
  totalPages: number,
): {
  currentPage: number;
  invalidPage: boolean;
} {
  if (pageIdx === undefined) {
    return {currentPage: 0, invalidPage: false};
  }

  if (pageIdx < 0 || pageIdx >= totalPages) {
    return {currentPage: 0, invalidPage: true};
  }

  return {currentPage: pageIdx, invalidPage: false};
}
