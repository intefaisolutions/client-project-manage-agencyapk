import { request } from './client';

export type ServiceCategoryStatus = 'ACTIVE' | 'INACTIVE';

export interface ServiceCategoryItem {
  _id: string;
  name: string;
  shortDescription?: string;
  description?: string;
  status: ServiceCategoryStatus;
  sortOrder: number;
  agencyId?: string;
  servicesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceCategoryMeta {
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  totalCategories: number;
  activeCategories: number;
  totalLinkedServices: number;
}

export interface CreateServiceCategoryPayload {
  name: string;
  shortDescription?: string;
  description?: string;
  status?: ServiceCategoryStatus;
  sortOrder?: number;
}

export interface UpdateServiceCategoryPayload {
  name?: string;
  shortDescription?: string;
  description?: string;
  status?: ServiceCategoryStatus;
  sortOrder?: number;
}

export const serviceCategoriesService = {
  /**
   * Fetch paginated list of service categories
   * GET /service-categories
   */
  getServiceCategories: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: ServiceCategoryItem[]; total: number; meta: ServiceCategoryMeta }> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
      query.append('status', params.status);
    }
    if (params?.search && params.search.trim()) {
      query.append('search', params.search.trim());
    }
    if (params?.page) {
      query.append('page', String(params.page));
    }
    if (params?.limit) {
      query.append('limit', String(params.limit));
    }

    const qs = query.toString();
    const endpoint = `/service-categories${qs ? `?${qs}` : ''}`;
    const data = await request<any>(endpoint);
    const payload = data?.data || data || {};

    const items: ServiceCategoryItem[] = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
      ? payload.data
      : [];

    const total =
      typeof payload.total === 'number'
        ? payload.total
        : typeof (data as any)?.total === 'number'
        ? (data as any).total
        : items.length;

    const rawMeta = payload.meta || (data as any)?.meta || {};
    const meta: ServiceCategoryMeta = {
      total,
      page: rawMeta.page ?? params?.page ?? 1,
      limit: rawMeta.limit ?? params?.limit ?? 10,
      totalPages: rawMeta.totalPages ?? Math.max(1, Math.ceil(total / (params?.limit || 10))),
      totalCategories: rawMeta.totalCategories ?? total,
      activeCategories:
        rawMeta.activeCategories ??
        items.filter((c) => c.status === 'ACTIVE').length,
      totalLinkedServices:
        rawMeta.totalLinkedServices ??
        items.reduce((acc, c) => acc + (c.servicesCount || 0), 0),
    };

    return { items, total, meta };
  },

  /**
   * Fetch category details by ID
   * GET /service-categories/:id
   */
  getCategoryById: async (id: string): Promise<ServiceCategoryItem> => {
    const data = await request<any>(`/service-categories/${id}`);
    return data?.data || data;
  },

  /**
   * Create a new service category
   * POST /service-categories
   */
  createServiceCategory: async (
    payload: CreateServiceCategoryPayload
  ): Promise<ServiceCategoryItem> => {
    const data = await request<any>('/service-categories', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name.trim(),
        shortDescription: payload.shortDescription?.trim() || undefined,
        description: payload.description?.trim() || undefined,
        status: payload.status || 'ACTIVE',
        sortOrder: typeof payload.sortOrder === 'number' ? payload.sortOrder : 0,
      }),
    });
    return data?.data || data;
  },

  /**
   * Update category fields
   * PATCH /service-categories/:id
   */
  updateServiceCategory: async (
    id: string,
    payload: UpdateServiceCategoryPayload
  ): Promise<ServiceCategoryItem> => {
    const body: Record<string, any> = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.shortDescription !== undefined)
      body.shortDescription = payload.shortDescription.trim();
    if (payload.description !== undefined)
      body.description = payload.description.trim();
    if (payload.status !== undefined) body.status = payload.status;
    if (payload.sortOrder !== undefined) body.sortOrder = payload.sortOrder;

    const data = await request<any>(`/service-categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    return data?.data || data;
  },

  /**
   * Toggle or update category status
   * PATCH /service-categories/:id/status
   */
  updateCategoryStatus: async (
    id: string,
    status: ServiceCategoryStatus
  ): Promise<ServiceCategoryItem> => {
    const data = await request<any>(`/service-categories/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data?.data || data;
  },

  /**
   * Delete category (permitted only when servicesCount === 0)
   * DELETE /service-categories/:id
   */
  deleteServiceCategory: async (
    id: string
  ): Promise<{ success: boolean; message: string }> => {
    const data = await request<any>(`/service-categories/${id}`, {
      method: 'DELETE',
    });
    return data?.data || data;
  },
};
