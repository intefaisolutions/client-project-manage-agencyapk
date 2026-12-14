import { request } from './client';
import { UserProfile } from './types';

export interface UpdateProfilePayload {
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  designation?: string;
}

export interface ProfileServiceResponse {
  success?: boolean;
  message?: string;
  data?: UserProfile;
}

export const profileService = {
  /**
   * Fetch current authenticated user's profile
   * GET /auth/me
   */
  getProfile: async (): Promise<UserProfile> => {
    return request<UserProfile>('/auth/me', {
      method: 'GET',
    });
  },

  /**
   * Update current user's personal details
   * PATCH /users/me/profile
   */
  updateProfile: async (payload: UpdateProfilePayload): Promise<UserProfile> => {
    const res = await request<any>('/users/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });

    // Handle both direct entity return and wrapped { success: true, data: UserProfile }
    if (res && res.data) {
      return res.data as UserProfile;
    }
    return res as UserProfile;
  },
};
