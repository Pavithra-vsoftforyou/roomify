import { z } from "zod";

export const MAX_PAGE_SIZE = 100;

/** page, pageSize, sort and dir as every admin listing accepts them. */
export const pagingQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(10),
  sort: z.string().trim().max(40).optional(),
  dir: z.enum(["asc", "desc"]).optional(),
});

export type Paging = z.infer<typeof pagingQuery>;
export type SortDir = "asc" | "desc";

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  sort: string;
  dir: SortDir;
}

export interface Paged<T> {
  rows: T[];
  meta: PageMeta;
}

/** Picks the requested sort column if it is allowed, else the default. */
export function sortOf<K extends string>(paging: Paging, allowed: readonly K[], fallback: K, fallbackDir: SortDir = "asc"): { sort: K; dir: SortDir } {
  const sort = allowed.includes(paging.sort as K) ? (paging.sort as K) : fallback;
  return { sort, dir: paging.dir ?? fallbackDir };
}

export function skipOf(paging: Paging): number {
  return (paging.page - 1) * paging.pageSize;
}

export function pageMeta(paging: Paging, total: number, sort: string, dir: SortDir): PageMeta {
  return { page: paging.page, pageSize: paging.pageSize, total, totalPages: Math.max(1, Math.ceil(total / paging.pageSize)), sort, dir };
}
