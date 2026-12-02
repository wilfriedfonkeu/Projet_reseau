"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  getAuthSnapshot,
  getCurrentUser,
  invalidateAuthSnapshot,
  loadUsersFromServer,
  syncSessionWithServer,
  login as authLogin,
  loginDemo as authLoginDemo,
  logout as authLogout,
  register as authRegister,
  updateProfile as authUpdateProfile,
  type AuthResult,
  type DtUser,
  type RegisterData,
} from "./auth-store";

const AUTH_EVENT = "dt-auth-change";

interface AuthContextType {
  user: DtUser | null;
  /** `true` tant que la session serveur n'a pas été vérifiée. */
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  loginDemo: (userId: string) => Promise<AuthResult>;
  logout: () => void;
  register: (data: RegisterData) => Promise<AuthResult>;
  updateProfile: (updates: Partial<DtUser>) => Promise<DtUser | null>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

/**
 * La session est une source de vérité externe : même snapshot `null` pendant
 * le rendu serveur et l'hydratation, puis lecture du cache local après
 * hydratation. Cela évite le mismatch `button` serveur / `div` client dans la
 * navbar quand un utilisateur est déjà connecté.
 */
function subscribeAuth(callback: () => void) {
  const handler = () => {
    invalidateAuthSnapshot();
    callback();
  };
  window.addEventListener("storage", handler);
  window.addEventListener("focus", handler);
  window.addEventListener(AUTH_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("focus", handler);
    window.removeEventListener(AUTH_EVENT, handler);
  };
}

function getServerAuthSnapshot(): DtUser | null {
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useSyncExternalStore(subscribeAuth, getAuthSnapshot, getServerAuthSnapshot);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      // L'annuaire est synchronisé en parallèle : les nouvelles inscriptions
      // faites sur d'autres navigateurs apparaîtront dans les contacts.
      void loadUsersFromServer();
      const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => ({ user: null }))) as {
        user?: DtUser | null;
      };
      if (data.user) {
        syncSessionWithServer(data.user);
      } else {
        // Cache local orphelin : plus de cookie serveur => plus de session.
        if (getCurrentUser()) authLogout();
      }
    } catch {
      // Serveur momentanément indisponible : on conserve le cache local.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    // Différé d'un microtask : la vérification serveur ne bloque pas le premier rendu
    // et n'est pas un setState synchrone dans le corps de l'effet.
    const bootstrap = async () => {
      await Promise.resolve();
      if (active) await refresh();
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    return authLogin(email, password);
  }, []);

  const loginDemo = useCallback(async (userId: string) => {
    return authLoginDemo(userId);
  }, []);

  const logout = useCallback(() => {
    authLogout();
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    return authRegister(data);
  }, []);

  const updateProfile = useCallback(async (updates: Partial<DtUser>) => {
    return authUpdateProfile(updates);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, loginDemo, logout, register, updateProfile, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
