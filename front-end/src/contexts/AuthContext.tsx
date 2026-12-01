import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/services/auth';
import { setStoredToken, getStoredToken, clearAuthStorage } from '@/utils/auth-storage';
import { AuthContext } from '@/contexts/auth-context';
import type { AuthUser } from '@/types/auth';

// Re-export para compatibilidade (ex.: cache do Vite que pedia clearAuthStorage de AuthContext)
// eslint-disable-next-line react-refresh/only-export-components -- utilitário compartilhado
export { clearAuthStorage } from '@/utils/auth-storage';

/** Guarda o id do usuário cujo acesso já foi registrado nesta sessão do navegador. */
const ACCESS_LOGGED_KEY = 'orion_access_logged';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [isAuthReady, setAuthReady] = useState(() => !getStoredToken());

  const login = useCallback(
    async (credentials: {
      cardNumber: string;
      unit: string;
      password: string;
    }) => {
      setLoading(true);
      try {
        queryClient.clear();
        const { user: userData, token: newToken } =
          await authApi.login(credentials);
        setUser(userData);
        setStoredToken(newToken);
      } finally {
        setLoading(false);
      }
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    setUser(null);
    clearAuthStorage();
    try {
      sessionStorage.removeItem(ACCESS_LOGGED_KEY);
    } catch {
      // ignora
    }
    queryClient.clear();
  }, [queryClient]);

  const updateUser = useCallback((userData: AuthUser) => {
    setUser(userData);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const data = await authApi.getMe(token);
      setUser((previous) => {
        const identityChanged =
          previous != null &&
          (previous.id !== data.user.id || previous.role !== data.user.role);
        if (identityChanged) {
          void queryClient.invalidateQueries({ queryKey: ['solicitations'] });
        }
        return data.user;
      });
    } catch {
      setUser(null);
      clearAuthStorage();
      queryClient.clear();
    }
  }, [queryClient]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    let cancelled = false;
    const timerId = window.setTimeout(() => {
      void refreshUser().finally(() => {
        if (!cancelled) setAuthReady(true);
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [refreshUser]);

  useEffect(() => {
    if (!getStoredToken()) return;

    const intervalId = window.setInterval(() => {
      void refreshUser();
    }, 15_000);

    const onFocus = () => {
      void refreshUser();
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshUser();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshUser]);

  // Registra o acesso no Orion uma vez por sessão do navegador (aba), tanto
  // após o login quanto ao reabrir o app com o token salvo. O /users/me roda
  // em polling, então não pode ser usado como gatilho.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    try {
      if (sessionStorage.getItem(ACCESS_LOGGED_KEY) === userId) return;
      sessionStorage.setItem(ACCESS_LOGGED_KEY, userId);
    } catch {
      // sessionStorage indisponível: segue e registra mesmo assim.
    }
    void authApi.registerAccess().catch(() => {
      try {
        sessionStorage.removeItem(ACCESS_LOGGED_KEY);
      } catch {
        // ignora
      }
    });
  }, [userId]);

  const value = useMemo(() => {
    const token = getStoredToken();
    return {
      user,
      token,
      isLoggedIn: !!token,
      isAuthReady,
      isLoading,
      login,
      logout,
      setLoading,
      updateUser,
      refreshUser,
    };
  }, [user, isAuthReady, isLoading, login, logout, updateUser, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
