import { request } from './client';

export interface AssignedMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  designation?: string;
  role?: string;
  avatarUrl?: string;
  status?: string;
}

export interface DepartmentItem {
  _id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  sortOrder: number;
  agencyId: string;
  memberCount?: number;
  teamMembers?: AssignedMember[];
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentStats {
  totalDepartments: number;
  activeDepartments: number;
  inactiveDepartments: number;
  totalTeamMembers: number;
}

export interface CreateDepartmentPayload {
  name: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  sortOrder?: number;
}

export interface UpdateDepartmentPayload {
  name?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  sortOrder?: number;
}

export const departmentsService = {
  /**
   * Fetch paginated list of agency departments
   * GET /departments
   */
  getDepartments: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: DepartmentItem[]; total: number }> => {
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
    const endpoint = `/departments${qs ? `?${qs}` : ''}`;
    const data = await request<any>(endpoint);
    const payload = data?.data || data || {};

    const items: DepartmentItem[] = Array.isArray(payload.items)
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
   * Fetch aggregate department counts
   * GET /departments/stats
   */
  getDepartmentStats: async (): Promise<DepartmentStats> => {
    try {
      const data = await request<any>('/departments/stats');
      const stats = data?.data || data;
      return {
        totalDepartments: stats?.totalDepartments ?? 0,
        activeDepartments: stats?.activeDepartments ?? 0,
        inactiveDepartments: stats?.inactiveDepartments ?? 0,
        totalTeamMembers: stats?.totalTeamMembers ?? 0,
      };
    } catch {
      return {
        totalDepartments: 0,
        activeDepartments: 0,
        inactiveDepartments: 0,
        totalTeamMembers: 0,
      };
    }
  },

  /**
   * Fetch single department with assigned team members
   * GET /departments/:id
   */
  getDepartmentById: async (id: string): Promise<DepartmentItem> => {
    const data = await request<any>(`/departments/${id}`);
    return data?.data || data;
  },

  /**
   * Create a new agency department
   * POST /departments
   */
  createDepartment: async (payload: CreateDepartmentPayload): Promise<DepartmentItem> => {
    const data = await request<any>('/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data?.data || data;
  },

  /**
   * Update an existing department
   * PATCH /departments/:id
   */
  updateDepartment: async (
    id: string,
    payload: UpdateDepartmentPayload
  ): Promise<DepartmentItem> => {
    const data = await request<any>(`/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return data?.data || data;
  },

  /**
   * Toggle department active / inactive status
   * PATCH /departments/:id/status
   */
  updateDepartmentStatus: async (
    id: string,
    status: 'ACTIVE' | 'INACTIVE'
  ): Promise<DepartmentItem> => {
    const data = await request<any>(`/departments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return data?.data || data;
  },

  /**
   * Delete a department (must have 0 assigned members)
   * DELETE /departments/:id
   */
  deleteDepartment: async (id: string): Promise<void> => {
    await request<any>(`/departments/${id}`, {
      method: 'DELETE',
    });
  },
};
