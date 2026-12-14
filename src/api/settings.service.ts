import { request } from './client';

export interface GeneralSettingsData {
  agencyName?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  logoUrl?: string;
  gstNumber?: string;
  address?: string;
}

export interface TATSetting {
  id: string;
  taskType: string;
  days: number;
}

export interface StatusConfigItem {
  _id: string;
  agencyId?: string;
  entityType: 'Task' | 'Content' | 'Project' | 'Lead' | string;
  status: string;
  label?: string;
  color?: string;
  order: number;
  isFinal: boolean;
  isActive: boolean;
}

export interface UpsertStatusConfigPayload {
  entityType: string;
  status: string;
  label?: string;
  color?: string;
  order?: number;
  isFinal?: boolean;
  isActive?: boolean;
}

export interface NotificationSettingsData {
  emailAlerts?: {
    taskAssigned?: boolean;
    taskOverdue?: boolean;
    shootScheduled?: boolean;
    clientApproval?: boolean;
  };
  inAppAlerts?: {
    statusChanges?: boolean;
    mentions?: boolean;
    chatMessages?: boolean;
    fileUploads?: boolean;
  };
  frequency?: 'INSTANT' | 'DAILY_DIGEST' | 'OFF';
}

export interface AgencyEmailAccount {
  _id?: string;
  label?: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  isDefault?: boolean;
  isActive: boolean;
}

export interface CreateEmailAccountPayload {
  label?: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface QuotationSettingsData {
  branding?: {
    companyName?: string;
    companyLogo?: string;
    address?: string;
    phone?: string;
    email?: string;
    gstNumber?: string;
  };
  appearance?: {
    template?: string;
    primaryColor?: string;
    currency?: string;
    dateFormat?: string;
  };
  defaults?: {
    validityDays?: number;
    termsAndConditions?: string;
    notes?: string;
  };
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

export const settingsService = {
  // ─── General Settings (Preserved) ────────────────────────────────────────
  getGeneralSettings: async (): Promise<GeneralSettingsData> => {
    try {
      const response = await request<any>('/settings/key/general_settings', {
        method: 'GET',
      });
      const setting = response?.data || response;
      return setting?.value || {};
    } catch {
      return {};
    }
  },

  updateGeneralSettings: async (data: GeneralSettingsData): Promise<GeneralSettingsData> => {
    const response = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'general_settings',
        value: data,
        group: 'general',
      }),
    });
    const setting = response?.data || response;
    return setting?.value || data;
  },

  syncCompanyProfile: async (data: GeneralSettingsData): Promise<void> => {
    const companyInfo = {
      name: data.agencyName?.trim() || undefined,
      logoUrl: data.logoUrl?.trim() || undefined,
      gstNumber: data.gstNumber?.trim().toUpperCase() || undefined,
      address: data.address?.trim() || undefined,
    };

    await request<any>('/users/me/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        companyInfo,
        gstNumber: companyInfo.gstNumber,
        logoUrl: data.logoUrl?.trim() || undefined,
      }),
    }).catch(() => {});
  },

  // ─── Status Configuration ────────────────────────────────────────────────
  getStatusConfigs: async (entityType?: string): Promise<StatusConfigItem[]> => {
    const qs = buildQuery({ entityType });
    const raw = await request<any>(`/settings/statuses${qs}`);
    const data = unwrap<any>(raw);
    return Array.isArray(data) ? data : [];
  },

  upsertStatusConfig: async (
    payload: UpsertStatusConfigPayload,
  ): Promise<StatusConfigItem> => {
    const raw = await request<any>('/settings/statuses', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<StatusConfigItem>(raw);
  },

  deleteStatusConfig: async (id: string): Promise<void> => {
    await request<any>(`/settings/statuses/${id}`, { method: 'DELETE' });
  },

  // ─── TAT Configuration ───────────────────────────────────────────────────
  getTATSettings: async (): Promise<TATSetting[]> => {
    const raw = await request<any>('/settings/key/tat_settings');
    const setting = unwrap<any>(raw);
    return Array.isArray(setting?.value) ? setting.value : [];
  },

  updateTATSettings: async (settings: TATSetting[]): Promise<TATSetting[]> => {
    const raw = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'tat_settings',
        value: settings,
        group: 'tat',
      }),
    });
    const setting = unwrap<any>(raw);
    return Array.isArray(setting?.value) ? setting.value : settings;
  },

  // ─── Notification Settings ───────────────────────────────────────────────
  getNotificationSettings: async (): Promise<NotificationSettingsData> => {
    const raw = await request<any>('/settings/key/notification_settings');
    const setting = unwrap<any>(raw);
    return setting?.value || {};
  },

  updateNotificationSettings: async (
    data: NotificationSettingsData,
  ): Promise<NotificationSettingsData> => {
    const raw = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'notification_settings',
        value: data,
        group: 'notifications',
      }),
    });
    const setting = unwrap<any>(raw);
    return setting?.value || data;
  },

  // ─── Email / SMTP Accounts ───────────────────────────────────────────────
  getEmailAccounts: async (params?: { search?: string }): Promise<{
    items: AgencyEmailAccount[];
    total: number;
  }> => {
    const qs = buildQuery({ search: params?.search });
    const raw = await request<any>(`/settings/email${qs}`);
    const data = unwrap<any>(raw);
    if (Array.isArray(data)) {
      return { items: data, total: data.length };
    }
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      total: data?.total ?? 0,
    };
  },

  createEmailAccount: async (
    payload: CreateEmailAccountPayload,
  ): Promise<AgencyEmailAccount> => {
    const raw = await request<any>('/settings/email', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  updateEmailAccount: async (
    id: string,
    payload: Partial<CreateEmailAccountPayload>,
  ): Promise<AgencyEmailAccount> => {
    const raw = await request<any>(`/settings/email/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  deleteEmailAccount: async (id: string): Promise<void> => {
    await request<any>(`/settings/email/${id}`, { method: 'DELETE' });
  },

  setDefaultEmailAccount: async (id: string): Promise<AgencyEmailAccount> => {
    const raw = await request<any>(`/settings/email/${id}/default`, {
      method: 'PATCH',
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  toggleEmailAccountActive: async (id: string): Promise<AgencyEmailAccount> => {
    const raw = await request<any>(`/settings/email/${id}/toggle`, {
      method: 'PATCH',
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  testEmailSettings: async (payload: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
    from?: string;
    testRecipientEmail?: string;
  }): Promise<{ success: boolean; message: string; verified?: boolean }> => {
    const raw = await request<any>('/settings/email/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<any>(raw);
  },

  // ─── Quotation Settings ──────────────────────────────────────────────────
  getQuotationSettings: async (): Promise<QuotationSettingsData> => {
    const raw = await request<any>('/settings/quotations');
    return unwrap<QuotationSettingsData>(raw) || {};
  },

  updateQuotationSettings: async (
    data: QuotationSettingsData,
  ): Promise<QuotationSettingsData> => {
    const raw = await request<any>('/settings/quotations', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return unwrap<QuotationSettingsData>(raw);
  },
};
