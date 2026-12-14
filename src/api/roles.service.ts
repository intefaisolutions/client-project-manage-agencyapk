import { request } from './client';

export interface RolePermissionItem {
  module: string;
  action: string[];
}

export interface ModulePermissionDefinition {
  module: string;
  label: string;
  description: string;
  actions: string[];
}

export const APP_MODULE_PERMISSIONS: ModulePermissionDefinition[] = [
  { module: 'dashboard', label: 'Dashboard & Analytics', description: 'Operational overview and KPIs.', actions: ['view'] },
  { module: 'user', label: 'Team & Staff Members', description: 'Internal team directory and profiles.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'department', label: 'Departments', description: 'Agency departments and units.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'client', label: 'Clients & Brands', description: 'Client accounts and brand profiles.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'project', label: 'Projects', description: 'Client projects and deliverables.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'task', label: 'Tasks & Workflow', description: 'Operational tasks and subtasks.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'lead', label: 'Leads & CRM', description: 'Prospects and pipeline stages.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'quotation', label: 'Quotations & Estimates', description: 'Commercial proposals and pricing.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'invoice', label: 'Invoices & Billing', description: 'Billing statements and receipts.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'agreement', label: 'Agreements & Contracts', description: 'Client contracts and signatures.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'role', label: 'Roles & Access Control', description: 'Custom roles and RBAC scopes.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'finance', label: 'Finance & Accounts', description: 'Budgets, expenses and profitability.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'chat', label: 'Communication Hub', description: 'Team and client chat channels.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'client_file', label: 'Client Files & Assets', description: 'File repository and brand assets.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'content', label: 'Content Pipeline', description: 'Social posts and content calendar.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'shoot', label: 'Shoots & Production', description: 'Shoot schedules and crew.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'approval', label: 'Approvals & Reviews', description: 'Review workflows and sign-offs.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'sop', label: 'SOPs & Guidelines', description: 'Standard operating procedures.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'service', label: 'Services Master', description: 'Agency services catalog.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'service_category', label: 'Service Categories', description: 'Service category groupings.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'performance', label: 'Marketing Performance', description: 'Ads & SEO analytics.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'report', label: 'Reports & Analytics', description: 'Executive reporting.', actions: ['view', 'create', 'updated', 'delete'] },
  { module: 'activity_log', label: 'Activity Logs', description: 'System audit trails.', actions: ['view'] },
  { module: 'setting', label: 'Agency Settings', description: 'Operating parameters and configs.', actions: ['view', 'updated'] },
];

export interface RoleItem {
  _id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  permissions: RolePermissionItem[];
  usersCount?: number;
  permissionsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const extractPermissionCodes = (role?: Partial<RoleItem> | null): string[] => {
  if (!role || !Array.isArray(role.permissions)) return [];
  const codes: string[] = [];
  for (const p of role.permissions) {
    if (p?.module && Array.isArray(p.action)) {
      for (const act of p.action) {
        const code = `${p.module}.${act}`;
        if (!codes.includes(code)) codes.push(code);
      }
    }
  }
  return codes;
};

export const formatPermissionsForPayload = (codes: string[]): RolePermissionItem[] => {
  const permMap: Record<string, string[]> = {};
  for (const code of codes) {
    if (typeof code === 'string' && code.includes('.')) {
      const [mod, ...rest] = code.split('.');
      const act = rest.join('.');
      if (mod && act) {
        const m = mod.trim().toLowerCase();
        const a = act.trim().toLowerCase();
        if (!permMap[m]) permMap[m] = [];
        if (!permMap[m].includes(a)) permMap[m].push(a);
      }
    }
  }
  return Object.entries(permMap).map(([module, action]) => ({ module, action }));
};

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

export const rolesService = {
  async getRoles(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: RoleItem[]; total: number }> {
    const qs = buildQuery({
      search: params?.search,
      status: params?.status && params.status !== 'All' ? params.status : undefined,
      page: params?.page,
      limit: params?.limit,
    });
    const raw = await request<any>(`/roles${qs}`);
    const payload = unwrap<any>(raw);
    const items: RoleItem[] = Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
    const total = typeof payload?.total === 'number' ? payload.total : items.length;
    return { items, total };
  },

  async createRole(payload: {
    name: string;
    description?: string;
    status?: 'ACTIVE' | 'INACTIVE';
    permissions?: RolePermissionItem[];
  }): Promise<RoleItem> {
    const raw = await request<any>('/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<RoleItem>(raw);
  },

  async updateRole(
    id: string,
    payload: {
      name?: string;
      description?: string;
      status?: 'ACTIVE' | 'INACTIVE';
      permissions?: RolePermissionItem[];
    },
  ): Promise<RoleItem> {
    const raw = await request<any>(`/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<RoleItem>(raw);
  },

  async updateRoleStatus(id: string, status: 'ACTIVE' | 'INACTIVE'): Promise<RoleItem> {
    const raw = await request<any>(`/roles/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return unwrap<RoleItem>(raw);
  },

  async deleteRole(id: string): Promise<void> {
    await request<any>(`/roles/${id}`, { method: 'DELETE' });
  },
};
