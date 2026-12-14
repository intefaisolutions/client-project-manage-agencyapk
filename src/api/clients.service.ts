import { request } from './client';

export interface ClientData {
  _id?: string;
  id?: string;
  agencyId?: string;
  name: string;
  industry?: string;
  location?: string;
  status?: string;
  primaryContact?: string;
  email?: string;
  phone?: string;
  accountManagerId?: any;
  accountManager?: {
    _id: string;
    name: string;
    email?: string;
    phone?: string;
    designation?: string;
    avatarUrl?: string;
  };
  brandAssetLinks?: string;
  driveFolderLink?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateClientInput {
  name: string;
  industry?: string;
  status?: string;
  primaryContact?: string;
  location?: string;
  accountManagerId?: string;
  brandAssetLinks?: string;
  driveFolderLink?: string;
  notes?: string;
  email?: string;
  phone?: string;
}

export interface PaginatedClientsResponse {
  items: ClientData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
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

export const clientsService = {
  async getClients(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedClientsResponse> {
    const qs = buildQuery({
      search: params?.search,
      status: params?.status && params.status !== 'ALL' ? params.status : undefined,
      page: params?.page,
      limit: params?.limit,
    });
    const raw = await request<any>(`/clients${qs}`);
    const payload = unwrap<any>(raw);

    const items: ClientData[] = Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
    const total =
      typeof payload?.total === 'number'
        ? payload.total
        : typeof raw?.total === 'number'
          ? raw.total
          : items.length;
    const limit = params?.limit ?? 12;

    return {
      items,
      total,
      page: payload?.page ?? params?.page ?? 1,
      limit,
      totalPages: payload?.totalPages ?? Math.max(1, Math.ceil(total / limit)),
    };
  },

  async getClientById(id: string): Promise<ClientData> {
    const raw = await request<any>(`/clients/${id}`);
    return unwrap<ClientData>(raw);
  },

  async createClient(payload: CreateClientInput): Promise<ClientData> {
    const raw = await request<any>('/clients', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<ClientData>(raw);
  },

  async updateClient(id: string, payload: Partial<CreateClientInput>): Promise<ClientData> {
    const raw = await request<any>(`/clients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<ClientData>(raw);
  },

  async assignClientTeam(
    clientId: string,
    accountManagerId: string,
  ): Promise<ClientData> {
    const raw = await request<any>(`/clients/${clientId}/team`, {
      method: 'PATCH',
      body: JSON.stringify({ accountManagerId }),
    });
    return unwrap<ClientData>(raw);
  },

  async deleteClient(id: string): Promise<void> {
    await request<any>(`/clients/${id}`, {
      method: 'DELETE',
    });
  },

  async fetchTeamUsers(): Promise<any[]> {
    try {
      const raw = await request<any>('/users?limit=100');
      const data = unwrap<any>(raw);
      return Array.isArray(data)
        ? data
        : Array.isArray(data?.users)
          ? data.users
          : Array.isArray(data?.items)
            ? data.items
            : [];
    } catch {
      return [];
    }
  },
};
