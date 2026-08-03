/**
 * Client-side auth session (JWT + user profile from API).
 */

import { renderCurrent, replace } from '../components/spa-router.js';
import { Routes } from './routing/routes.js';

const AUTH_USER_KEY = 'spa_auth_user';
const TOKEN_KEY = 'pharma_token';

export const ROLES = {
  CUSTOMER: 'customer',
  TENANT_ADMIN: 'tenant_admin',
  SUPER_ADMIN: 'super_admin',
};

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getAuthUser() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function displayName(user) {
  if (!user) return '';
  const parts = [user.firstName, user.lastName].filter(Boolean);
  if (parts.length) return parts.join(' ');
  return user.name || user.email || '';
}

export function isAuthenticated() {
  return Boolean(getAuthUser() && getAuthToken());
}

const PENDING_VERIFICATION_KEY = 'auth:pendingVerification';

export function setPendingVerification({ email, password }) {
  try {
    sessionStorage.setItem(
      PENDING_VERIFICATION_KEY,
      JSON.stringify({ email, password }),
    );
  } catch {
    /* ignore */
  }
}

export function getPendingVerification() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_VERIFICATION_KEY) || 'null');
  } catch {
    return null;
  }
}

export function clearPendingVerification() {
  try {
    sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
  } catch {
    /* ignore */
  }
}

export function isEmailNotVerifiedError(message) {
  return String(message || '').toLowerCase().includes('verify your email');
}

/** Navigate to OTP verification (stores credentials for auto-login after verify). */
export function redirectToVerifyEmail(email, { password, replaceHistory = true } = {}) {
  const normalizedEmail = String(email || '').trim();
  if (!normalizedEmail) return false;

  if (password) {
    setPendingVerification({ email: normalizedEmail, password });
  }

  if (replaceHistory) {
    history.replaceState({}, '', Routes.verifyEmail(normalizedEmail));
    renderCurrent();
  } else {
    replace('verify-email', { email: normalizedEmail });
  }

  return true;
}

/** Remember where to send the user after sign-in / sign-up. */
export function setAuthRedirect(path) {
  try {
    sessionStorage.setItem('auth:redirect', path);
  } catch {
    /* ignore */
  }
}

/**
 * Apply stored post-login redirect. Returns true when navigation was handled.
 * Caller should invoke renderCurrent() when this returns true.
 */
export function followAuthRedirectAfterLogin(user = getAuthUser()) {
  let redirect = null;
  try {
    redirect = sessionStorage.getItem('auth:redirect');
    if (redirect) sessionStorage.removeItem('auth:redirect');
  } catch {
    /* ignore */
  }

  if (!redirect) return false;
  if (redirect.startsWith('/admin')) {
    if (!canAccessAdmin(user)) return false;
    history.replaceState({}, '', redirect);
    return true;
  }

  history.replaceState({}, '', redirect);
  return true;
}

export function setAuthSession({ token, user }) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  const normalized = normalizeUser(user);
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalized));
  window.dispatchEvent(new CustomEvent('auth:changed', { detail: { user: normalized } }));
  return normalized;
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  window.dispatchEvent(new CustomEvent('auth:changed', { detail: { user: null } }));
}

export function isTenantAdmin(user = getAuthUser()) {
  if (!user) return false;
  return (
    user.role === ROLES.TENANT_ADMIN || user.role === ROLES.SUPER_ADMIN
  );
}

export function canAccessAdmin(user = getAuthUser()) {
  if (!user) return false;
  return user.role === ROLES.TENANT_ADMIN || isSuperAdmin(user);
}

export function isSuperAdmin(user = getAuthUser()) {
  if (!user) return false;
  return user.isPlatformAdmin === true || user.role === ROLES.SUPER_ADMIN;
}

export function canAccessSuperAdmin(user = getAuthUser()) {
  return isSuperAdmin(user);
}

export function normalizeUser(raw) {
  if (!raw) return null;
  const role = raw.role || raw.roleName || ROLES.CUSTOMER;
  const name = displayName({
    firstName: raw.firstName ?? raw.first_name,
    lastName: raw.lastName ?? raw.last_name,
    name: raw.name,
    email: raw.email,
  });
  
  const normalized = {
    id: raw.id,
    email: raw.email,
    firstName: raw.firstName ?? raw.first_name ?? null,
    lastName: raw.lastName ?? raw.last_name ?? null,
    name,
    role,
    roleId: raw.roleId ?? raw.role_id,
    tenantId: raw.tenantId ?? raw.tenant_id ?? null,
    isPlatformAdmin: !!(raw.isPlatformAdmin ?? raw.is_platform_admin),
    enabledFeatures: Array.isArray(raw.enabledFeatures ?? raw.enabled_features) 
      ? (raw.enabledFeatures ?? raw.enabled_features) 
      : [],
  };

  return normalized;
}
