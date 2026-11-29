/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LocalDbResponse<T = any> {
  data: T | null;
  error: { message: string; details?: string; code?: string } | null;
  count: number | null;
}

export interface LocalFilter {
  type: 'eq' | 'neq' | 'in' | 'ilike' | 'gte' | 'lte' | 'contains';
  column: string;
  value: any;
}

function getApiEndpoint(): string {
  if (typeof window !== 'undefined') return '/api/local-db';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL;
  if (appUrl) return `${appUrl.replace(/\/$/, '')}/api/local-db`;
  const host = process.env.HOST || '127.0.0.1';
  const port = process.env.PORT || '3000';
  return `http://${host}:${port}/api/local-db`;
}

export class LocalQueryBuilder<T = any> implements PromiseLike<LocalDbResponse<T>> {
  private table: string;
  private mutationType: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private selectedColumns = '*';
  private countOption?: 'exact';
  private filters: LocalFilter[] = [];
  private orderClause?: { column: string; ascending: boolean };
  private limitCount?: number;
  private rangeBounds?: { from: number; to: number };
  private isSingle = false;
  private isMaybeSingle = false;
  private mutationData: any = null;
  private upsertOptions?: { onConflict?: string; ignoreDuplicates?: boolean };

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*', options?: { count?: 'exact' }) {
    this.selectedColumns = columns;
    if (options?.count) this.countOption = options.count;
    return this;
  }

  eq(column: string, value: any) { this.filters.push({ type: 'eq', column, value }); return this; }
  neq(column: string, value: any) { this.filters.push({ type: 'neq', column, value }); return this; }
  in(column: string, values: any[]) { this.filters.push({ type: 'in', column, value: values }); return this; }
  ilike(column: string, pattern: string) { this.filters.push({ type: 'ilike', column, value: pattern }); return this; }
  gte(column: string, value: any) { this.filters.push({ type: 'gte', column, value }); return this; }
  lte(column: string, value: any) { this.filters.push({ type: 'lte', column, value }); return this; }
  contains(column: string, value: any) { this.filters.push({ type: 'contains', column, value }); return this; }
  order(column: string, options?: { ascending?: boolean }) {
    this.orderClause = { column, ascending: options?.ascending !== false };
    return this;
  }
  limit(count: number) { this.limitCount = count; return this; }
  range(from: number, to: number) { this.rangeBounds = { from, to }; return this; }
  single() { this.isSingle = true; return this; }
  maybeSingle() { this.isMaybeSingle = true; return this; }
  insert(data: any | any[]) { this.mutationType = 'insert'; this.mutationData = data; return this; }
  update(data: any) { this.mutationType = 'update'; this.mutationData = data; return this; }
  upsert(data: any | any[], options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.mutationType = 'upsert';
    this.mutationData = data;
    this.upsertOptions = options;
    return this;
  }
  delete() { this.mutationType = 'delete'; return this; }

  private async execute(): Promise<LocalDbResponse<T>> {
    const querySpec = {
      type: this.mutationType,
      selectedColumns: this.selectedColumns,
      count: this.countOption,
      filters: this.filters,
      order: this.orderClause,
      limit: this.limitCount,
      range: this.rangeBounds,
      single: this.isSingle,
      maybeSingle: this.isMaybeSingle,
      data: this.mutationData,
      upsertOptions: this.upsertOptions
    };

    try {
      const res = await fetch(getApiEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          table: this.table,
          ...querySpec,
          query: querySpec
        })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errorMsg = body.error || res.statusText || 'Query failed';
        return { data: null, error: typeof errorMsg === 'string' ? { message: errorMsg } : errorMsg, count: null };
      }
      return { data: (body.data !== undefined ? body.data : null) as T, error: body.error ?? null, count: body.count ?? null };
    } catch (err: any) {
      return { data: null, error: { message: err?.message || 'Network error connecting to local database' }, count: null };
    }
  }

  then<TResult1 = LocalDbResponse<T>, TResult2 = never>(
    onfulfilled?: ((value: LocalDbResponse<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  catch<TResult = never>(
    onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null
  ): Promise<LocalDbResponse<T> | TResult> {
    return this.execute().then(undefined, onrejected);
  }
}

export const localDbClient = {
  from<T = any>(table: string): LocalQueryBuilder<T> {
    return new LocalQueryBuilder<T>(table);
  },

  async rpc<T = any>(fnName: string, params?: Record<string, any>): Promise<LocalDbResponse<T>> {
    try {
      const res = await fetch(getApiEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ type: 'rpc', rpc: fnName, fnName, params: params || {} })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errorMsg = body.error || res.statusText || 'RPC execution failed';
        return { data: null, error: typeof errorMsg === 'string' ? { message: errorMsg } : errorMsg, count: null };
      }
      return { data: (body.data !== undefined ? body.data : null) as T, error: body.error ?? null, count: body.count ?? null };
    } catch (err: any) {
      return { data: null, error: { message: err?.message || 'Network error executing RPC' }, count: null };
    }
  }
};
