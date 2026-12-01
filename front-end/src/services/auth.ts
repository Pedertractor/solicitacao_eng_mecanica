import type { AuthUser } from '@/types/auth';
import api from '@/utils/axiosConfig';

export const authApi = {
  async login(credentials: {
    cardNumber: string;
    unit: string;
    password: string;
  }) {
    const { data } = await api.post<{ user: AuthUser; token: string }>(
      '/users/login',
      credentials,
    );
    return data;
  },

  async getMe(token: string) {
    const { data } = await api.get<{ user: AuthUser }>('/users/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },

  /** Registra no Orion (via back-end) que o usuário entrou na aplicação. */
  async registerAccess() {
    await api.post('/users/me/access');
  },

  async updateNotificationEmail(email: string | null) {
    const { data } = await api.put<{ user: AuthUser }>(
      '/users/me/notification-email',
      { email },
    );
    return data;
  },
};
