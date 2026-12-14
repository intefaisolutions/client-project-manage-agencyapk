import { request } from './client';

export type PortfolioStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface PortfolioItem {
  _id: string;
  agencyId?: string;
  serviceCategoryId: string | { _id: string; name: string };
  serviceCategory?: { _id: string; name: string; shortDescription?: string };
  pdf?: string;
  website?: string;
  status: PortfolioStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePortfolioInput {
  serviceCategoryId: string;
  pdf?: string;
  website?: string;
  status?: PortfolioStatus;
}

function buildQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
  );
  if (entries.length === 0) return '';
  return (
    '?' +
    entries
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`)
      .join('&')
  );
}

function unwrap<T>(res: any): T {
  return res?.data !== undefined ? res.data : res;
}

export const portfolioService = {
  async getPortfolios(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: PortfolioItem[]; total: number }> {
    const qs = buildQuery({
      search: params?.search,
      status: params?.status && params.status !== 'ALL' ? params.status : undefined,
      page: params?.page,
      limit: params?.limit,
    });
    const raw = await request<any>(`/portfolio${qs}`);
    const payload = unwrap<any>(raw);
    const items: PortfolioItem[] = Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
    const total =
      typeof payload?.total === 'number' ? payload.total : items.length;
    return { items, total };
  },

  async createPortfolio(input: CreatePortfolioInput): Promise<PortfolioItem> {
    const raw = await request<any>('/portfolio', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return unwrap<PortfolioItem>(raw);
  },

  async updatePortfolio(
    id: string,
    input: Partial<CreatePortfolioInput>,
  ): Promise<PortfolioItem> {
    const raw = await request<any>(`/portfolio/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
    return unwrap<PortfolioItem>(raw);
  },

  async deletePortfolio(id: string): Promise<void> {
    await request<any>(`/portfolio/${id}`, { method: 'DELETE' });
  },
};
