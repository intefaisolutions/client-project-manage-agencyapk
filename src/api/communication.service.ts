import { request } from './client';

export type ChatGroupType = 'INTERNAL' | 'CLIENT';
export type ChatGroupStatus = 'ACTIVE' | 'ARCHIVED';
export type ParticipantType = 'TEAM_MEMBER' | 'CLIENT_CONTACT';
export type GroupRole = 'ADMIN' | 'MEMBER' | 'OBSERVER';
export type ChatMessageType = 'TEXT' | 'FILE' | 'IMAGE' | 'SYSTEM';
export type VisibilityLevel = 'HIDDEN' | 'SELECTED' | 'ALL';
export type PrivacyField =
  | 'phone'
  | 'email'
  | 'designation'
  | 'department'
  | 'clientContactInfo'
  | 'clientBusinessDetails';

export interface ChatVisibilityPolicy {
  _id?: string;
  groupId: string;
  subjectUserId?: any;
  targetUserId?: any;
  field: PrivacyField;
  visibility: VisibilityLevel;
  allowedUserIds?: any[];
}

export interface ChatAttachment {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  s3Key?: string;
  isInternalOnly?: boolean;
}

export interface SanitizedParticipant {
  _id: string;
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  role: string;
  avatarUrl?: string;
  participantType: ParticipantType;
  groupRole?: GroupRole;
  email?: string;
  phone?: string;
  designation?: string;
  department?: string;
  isEmailMasked?: boolean;
  isPhoneMasked?: boolean;
  isDesignationHidden?: boolean;
  isDepartmentHidden?: boolean;
}

export interface ChatGroup {
  _id: string;
  name: string;
  description?: string;
  type: ChatGroupType;
  clientId?: {
    _id: string;
    name: string;
    industry?: string;
    primaryContact?: string;
    email?: string;
    phone?: string;
    location?: string;
  } | null;
  createdBy?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  status: ChatGroupStatus;
  settings?: {
    allowMemberInvites: boolean;
    allowAttachments: boolean;
    clientNotesVisible: boolean;
  };
  unreadCount?: number;
  lastMessage?: {
    _id: string;
    text: string;
    messageType: ChatMessageType;
    createdAt: string;
    sender?: {
      _id: string;
      firstName: string;
      lastName: string;
      email?: string;
      avatarUrl?: string;
    };
    attachmentsCount?: number;
  } | null;
  memberCount?: number;
  myRole?: GroupRole;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  _id: string;
  groupId: string;
  senderId: string;
  sender?: SanitizedParticipant | null;
  messageType: ChatMessageType;
  text: string;
  attachments: ChatAttachment[];
  replyToMessageId?: {
    _id: string;
    text: string;
    senderId: any;
    messageType: string;
    createdAt: string;
  } | null;
  isInternalNote: boolean;
  isPinned: boolean;
  editedAt?: string | null;
  createdAt: string;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
  type: ChatGroupType;
  clientId?: string;
  members?: Array<{
    userId: string;
    participantType?: ParticipantType;
    groupRole?: GroupRole;
  }>;
  settings?: {
    allowMemberInvites?: boolean;
    allowAttachments?: boolean;
    clientNotesVisible?: boolean;
  };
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

export const communicationService = {
  async listGroups(type?: string, search?: string): Promise<ChatGroup[]> {
    const qs = buildQuery({
      type: type && type !== 'ALL' ? type : undefined,
      search,
    });
    const raw = await request<any>(`/chats${qs}`);
    const data = unwrap<any>(raw);
    return Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  },

  async getGroupDetails(id: string): Promise<{
    group: ChatGroup;
    members: SanitizedParticipant[];
    policies: any[];
  }> {
    const raw = await request<any>(`/chats/groups/${id}`);
    return unwrap<any>(raw);
  },

  async createGroup(payload: CreateGroupPayload): Promise<ChatGroup> {
    const raw = await request<any>('/chats/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<ChatGroup>(raw);
  },

  async archiveGroup(id: string): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/archive`, {
      method: 'POST',
    });
    return unwrap<any>(raw);
  },

  async addMembers(
    id: string,
    members: Array<{ userId: string; participantType?: string; groupRole?: string }>,
  ): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/members`, {
      method: 'POST',
      body: JSON.stringify({ members }),
    });
    return unwrap<any>(raw);
  },

  async removeMember(id: string, userId: string): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/members/${userId}`, {
      method: 'DELETE',
    });
    return unwrap<any>(raw);
  },

  async listMessages(
    id: string,
    page = 1,
    limit = 50,
  ): Promise<{ items: ChatMessage[]; total: number }> {
    const qs = buildQuery({ page, limit });
    const raw = await request<any>(`/chats/groups/${id}/messages${qs}`);
    const payload = unwrap<any>(raw);
    const items = Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
    return {
      items,
      total: typeof payload?.total === 'number' ? payload.total : items.length,
    };
  },

  async sendMessage(
    id: string,
    data: {
      text?: string;
      messageType?: string;
      attachments?: any[];
      replyToMessageId?: string;
      isInternalNote?: boolean;
    },
  ): Promise<ChatMessage> {
    const raw = await request<any>(`/chats/groups/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrap<ChatMessage>(raw);
  },

  async updateMessage(
    id: string,
    messageId: string,
    data: { text?: string; isPinned?: boolean },
  ): Promise<ChatMessage> {
    const raw = await request<any>(`/chats/groups/${id}/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return unwrap<ChatMessage>(raw);
  },

  async deleteMessage(id: string, messageId: string): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/messages/${messageId}`, {
      method: 'DELETE',
    });
    return unwrap<any>(raw);
  },

  async markAsRead(id: string): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/read`, {
      method: 'POST',
    });
    return unwrap<any>(raw);
  },

  async getVisibility(id: string): Promise<ChatVisibilityPolicy[]> {
    const raw = await request<any>(`/chats/groups/${id}/visibility`);
    const data = unwrap<any>(raw);
    return Array.isArray(data) ? data : [];
  },

  async updateVisibility(id: string, policies: any[]): Promise<any> {
    const raw = await request<any>(`/chats/groups/${id}/visibility`, {
      method: 'PUT',
      body: JSON.stringify({ policies }),
    });
    return unwrap<any>(raw);
  },

  async fetchUsers(): Promise<any[]> {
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

  async fetchClients(): Promise<any[]> {
    try {
      const raw = await request<any>('/clients?limit=100');
      const data = unwrap<any>(raw);
      return Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
          ? data
          : [];
    } catch {
      return [];
    }
  },
};
