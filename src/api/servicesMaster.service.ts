import { request } from './client';

// ── Status ───────────────────────────────────────────────────────────────────
export type ServiceMasterStatus = 'Active' | 'Inactive';

// ── Deliverable sub-document ──────────────────────────────────────────────────
export interface ServiceDeliverable {
  _id?: string;
  name: string;
  description?: string;
  quantity?: number;
  unit?: string;
  included?: boolean;
}

// ── Main Service Master model ─────────────────────────────────────────────────
export interface ServiceMasterItem {
  _id: string;
  name: string;
  category?: string;
  categoryId?: string;
  shortDescription: string;
  detailedDescription?: string;
  status: ServiceMasterStatus;
  defaultPrice: number;
  pricingType: 'Fixed Price' | 'Per Hour' | 'Per Unit' | 'Custom';
  billingCycle: 'One Time' | 'Monthly' | 'Quarterly' | 'Half Yearly' | 'Yearly';
  minimumQuantity?: number;
  maximumQuantity?: number;
  taxApplicable?: boolean;
  taxRate?: number;
  deliverables?: ServiceDeliverable[];
  internalNotes?: string;
  tags?: string[];
  agencyId?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ── Create Payload ────────────────────────────────────────────────────────────
export interface CreateServiceMasterPayload {
  name: string;
  category?: string;
  categoryId?: string;
  shortDescription: string;
  detailedDescription?: string;
  status?: ServiceMasterStatus;
  defaultPrice: number;
  pricingType: string;
  billingCycle: string;
  minimumQuantity?: number;
  maximumQuantity?: number;
  taxApplicable?: boolean;
  taxRate?: number;
  deliverables?: ServiceDeliverable[];
  internalNotes?: string;
  tags?: string[];
}

// ── Update Payload ────────────────────────────────────────────────────────────
export type UpdateServiceMasterPayload = Partial<CreateServiceMasterPayload>;

export const servicesMasterService = {
  /**
   * Fetch paginated service list
   * GET /services
   */
  getServices: async (params?: {
    search?: string;
    category?: string;
    categoryId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: ServiceMasterItem[]; total: number }> => {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.append('search', params.search.trim());
    if (params?.category?.trim()) query.append('category', params.category.trim());
    if (params?.categoryId?.trim()) query.append('categoryId', params.categoryId.trim());
    if (params?.status?.trim()) query.append('status', params.status.trim());
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));

    const qs = query.toString();
    const data = await request<any>(`/services${qs ? `?${qs}` : ''}`);
    const payload = data?.data || data || {};

    const items: ServiceMasterItem[] = Array.isArray(payload.items)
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

    return { items, total };
  },

  /**
   * Fetch a single service by ID
   * GET /services/:id
   */
  getServiceById: async (id: string): Promise<ServiceMasterItem> => {
    const data = await request<any>(`/services/${id}`);
    return data?.data || data;
  },

  /**
   * Create a new service
   * POST /services
   */
  createService: async (
    payload: CreateServiceMasterPayload
  ): Promise<ServiceMasterItem> => {
    const body: Record<string, any> = {
      name: payload.name.trim(),
      shortDescription: payload.shortDescription.trim(),
      defaultPrice: Number(payload.defaultPrice) || 0,
      pricingType: payload.pricingType,
      billingCycle: payload.billingCycle,
      status: payload.status || 'Active',
    };
    if (payload.category?.trim()) body.category = payload.category.trim();
    if (payload.categoryId?.trim()) body.categoryId = payload.categoryId.trim();
    if (payload.detailedDescription?.trim())
      body.detailedDescription = payload.detailedDescription.trim();
    if (payload.minimumQuantity !== undefined && payload.minimumQuantity !== null)
      body.minimumQuantity = Number(payload.minimumQuantity);
    if (payload.maximumQuantity !== undefined && payload.maximumQuantity !== null)
      body.maximumQuantity = Number(payload.maximumQuantity);
    if (payload.taxApplicable !== undefined) body.taxApplicable = Boolean(payload.taxApplicable);
    if (payload.taxRate !== undefined) body.taxRate = Number(payload.taxRate) || 0;
    if (payload.deliverables && payload.deliverables.length > 0)
      body.deliverables = payload.deliverables;
    if (payload.internalNotes?.trim()) body.internalNotes = payload.internalNotes.trim();
    if (payload.tags && payload.tags.length > 0) body.tags = payload.tags;

    const data = await request<any>('/services', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return data?.data || data;
  },

  /**
   * Update an existing service
   * PUT /services/:id  (backend uses PUT for full update)
   */
  updateService: async (
    id: string,
    payload: UpdateServiceMasterPayload
  ): Promise<ServiceMasterItem> => {
    const body: Record<string, any> = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.shortDescription !== undefined)
      body.shortDescription = payload.shortDescription.trim();
    if (payload.category !== undefined) body.category = payload.category;
    if (payload.categoryId !== undefined) body.categoryId = payload.categoryId;
    if (payload.detailedDescription !== undefined)
      body.detailedDescription = payload.detailedDescription?.trim() ?? '';
    if (payload.defaultPrice !== undefined)
      body.defaultPrice = Number(payload.defaultPrice) || 0;
    if (payload.pricingType !== undefined) body.pricingType = payload.pricingType;
    if (payload.billingCycle !== undefined) body.billingCycle = payload.billingCycle;
    if (payload.minimumQuantity !== undefined) body.minimumQuantity = payload.minimumQuantity;
    if (payload.maximumQuantity !== undefined) body.maximumQuantity = payload.maximumQuantity;
    if (payload.taxApplicable !== undefined) body.taxApplicable = Boolean(payload.taxApplicable);
    if (payload.taxRate !== undefined) body.taxRate = Number(payload.taxRate) || 0;
    if (payload.status !== undefined) body.status = payload.status;
    if (payload.deliverables !== undefined) body.deliverables = payload.deliverables;
    if (payload.internalNotes !== undefined) body.internalNotes = payload.internalNotes?.trim() ?? '';
    if (payload.tags !== undefined) body.tags = payload.tags;

    const data = await request<any>(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    return data?.data || data;
  },

  /**
   * Toggle service status
   * PATCH /services/:id/status
   */
  updateServiceStatus: async (
    id: string,
    status: ServiceMasterStatus
  ): Promise<ServiceMasterItem> => {
    const data = await request<any>(`/services/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data?.data || data;
  },

  /**
   * Delete a service
   * DELETE /services/:id
   */
  deleteService: async (id: string): Promise<{ id: string; deleted: boolean }> => {
    const data = await request<any>(`/services/${id}`, { method: 'DELETE' });
    return data?.data || data;
  },
};
