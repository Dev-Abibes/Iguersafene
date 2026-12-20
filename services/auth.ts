import { useState, useEffect, useCallback } from 'react';
import type { AccountUser, UserRole } from '../types';

export interface AuthUser extends AccountUser {
  isEnvAdmin?: boolean;
}

export interface AuthStatus {
  needsSetup: boolean;
  envAdminConfigured: boolean;
  hasUsers: boolean;
}

const AUTH_CHANGE_EVENT = 'iguersafene_auth_updated';

// Keep auth token strictly in JS memory (never persisted in localStorage/sessionStorage)
let inMemoryToken: string | null = null;
let inMemoryUser: AuthUser | null = null;

function broadcastAuthChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT));
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function getCurrentUser(): AuthUser | null {
  return inMemoryUser;
}

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }
  return headers;
}

export function clearAuthSession(): void {
  inMemoryToken = null;
  inMemoryUser = null;
  broadcastAuthChange();
}

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await fetch('/api/auth/status');
  if (!res.ok) {
    throw new Error('Impossible de vérifier le statut d\'authentification.');
  }
  return res.json();
}

export async function setupInitialAdmin(input: {
  username: string;
  displayName: string;
  password: string;
}): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token || !data.user) {
    return { ok: false, error: data.error || 'Échec de la création du compte administrateur.' };
  }
  inMemoryToken = data.token;
  inMemoryUser = data.user;
  broadcastAuthChange();
  return { ok: true, user: data.user };
}

export async function loginWithCredentials(
  username: string,
  password: string
): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.token || !data.user) {
    return { ok: false, error: data.error || 'Identifiant ou mot de passe incorrect.' };
  }
  inMemoryToken = data.token;
  inMemoryUser = data.user;
  broadcastAuthChange();
  return { ok: true, user: data.user };
}

export async function logoutSession(): Promise<void> {
  const token = inMemoryToken;
  clearAuthSession();
  if (token) {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => undefined);
  }
}

export async function refreshCurrentSession(): Promise<AuthUser | null> {
  if (!inMemoryToken) return null;
  try {
    const res = await fetch('/api/auth/me', {
      headers: getAuthHeaders()
    });
    if (!res.ok) {
      clearAuthSession();
      return null;
    }
    const data = await res.json();
    inMemoryUser = data.user || null;
    broadcastAuthChange();
    return inMemoryUser;
  } catch {
    return inMemoryUser;
  }
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/auth/change-password', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ currentPassword, newPassword })
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && data.error?.includes('Session')) {
    clearAuthSession();
  }
  if (!res.ok) {
    return { ok: false, error: data.error || 'Impossible de modifier le mot de passe.' };
  }
  return { ok: true };
}

// =====================================================================
// ADMIN USER MANAGEMENT API
// =====================================================================

export async function fetchUsers(): Promise<{
  ok: boolean;
  users?: AccountUser[];
  envAdminUsername?: string | null;
  error?: string;
}> {
  const res = await fetch('/api/users', { headers: getAuthHeaders() });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) clearAuthSession();
  if (!res.ok) {
    return { ok: false, error: data.error || 'Impossible de charger les comptes.' };
  }
  return { ok: true, users: data.users || [], envAdminUsername: data.envAdminUsername || null };
}

export async function createUserAccount(input: {
  username: string;
  displayName: string;
  role: UserRole;
  password: string;
  isActive: boolean;
}): Promise<{ ok: boolean; user?: AccountUser; error?: string }> {
  const res = await fetch('/api/users', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(input)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) clearAuthSession();
  if (!res.ok) {
    return { ok: false, error: data.error || 'Impossible de créer le compte.' };
  }
  return { ok: true, user: data.user };
}

export async function updateUserAccount(
  id: string,
  updates: {
    displayName?: string;
    role?: UserRole;
    password?: string;
    isActive?: boolean;
  }
): Promise<{ ok: boolean; user?: AccountUser; error?: string }> {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) clearAuthSession();
  if (!res.ok) {
    return { ok: false, error: data.error || 'Impossible de mettre à jour le compte.' };
  }
  return { ok: true, user: data.user };
}

export async function deleteUserAccount(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) clearAuthSession();
  if (!res.ok) {
    return { ok: false, error: data.error || 'Impossible de supprimer le compte.' };
  }
  return { ok: true };
}

// React Hook
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(inMemoryUser);
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);

  const reloadStatus = useCallback(async () => {
    setIsLoadingStatus(true);
    try {
      const status = await fetchAuthStatus();
      setAuthStatus(status);
    } catch {
      setAuthStatus({ needsSetup: false, envAdminConfigured: false, hasUsers: true });
    } finally {
      setIsLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    reloadStatus();
    const handleSync = () => {
      setUser(inMemoryUser);
    };
    window.addEventListener(AUTH_CHANGE_EVENT, handleSync);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, handleSync);
  }, [reloadStatus]);

  return {
    user,
    token: inMemoryToken,
    isAuthenticated: Boolean(user && inMemoryToken),
    isAdmin: user?.role === 'admin',
    authStatus,
    isLoadingStatus,
    reloadStatus,
    setup: async (input: { username: string; displayName: string; password: string }) => {
      const res = await setupInitialAdmin(input);
      if (res.ok) {
        setAuthStatus({ needsSetup: false, envAdminConfigured: false, hasUsers: true });
      }
      return res;
    },
    login: loginWithCredentials,
    logout: async () => {
      await logoutSession();
      await reloadStatus();
    },
    changePassword: changeOwnPassword
  };
}
