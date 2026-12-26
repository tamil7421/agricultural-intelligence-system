/**
 * CENTRALIZED API FETCH UTILITY WITH SESSION-UPGRADE INTERCEPTION
 * 
 * Strict Architectural Rules:
 * 1. Preserves native window.fetch behavior, arguments, options, headers, and responses.
 * 2. Fully supports JSON, FormData, URLSearchParams, Blobs, and stream payloads.
 * 3. Never mutates Content-Type boundaries for multipart/FormData uploads.
 * 4. Inspects 401 responses specifically for { code: 'SESSION_UPGRADE_REQUIRED' } via response.clone().
 * 5. Returns the original, unconsumed Response object to the calling component.
 * 6. Triggers centralized session cleanup, preservation of preferences, and redirect to /login.
 * 7. Ignores normal 401s (e.g. invalid credentials), 403s, 400s, 500s, and network errors.
 */

let isSessionUpgradeInProgress = false;

/**
 * Triggers the centralized session-upgrade flow.
 * - Clears obsolete authentication keys from localStorage ('token', 'role', 'name', 'admin', 'farmerToken')
 * - Preserves non-sensitive preferences ('language', 'theme', 'farmer_appearance_mode', 'admin_appearance_mode')
 * - Sets the session-upgrade notice flag in sessionStorage ('session_upgrade_notice')
 * - Prevents multiple concurrent redirects / redirect loops
 * - Redirects to /login
 */
export function triggerSessionUpgrade(reason = 'SESSION_UPGRADE_REQUIRED') {
  if (isSessionUpgradeInProgress) {
    return;
  }

  // Prevent redirect loops if the user is already on the login selection page
  const currentPath = typeof window !== 'undefined' && window.location ? window.location.pathname.toLowerCase().replace(/\/+$/, '') : '';
  if (currentPath === '/login') {
    try {
      sessionStorage.setItem('session_upgrade_notice', 'true');
    } catch (err) {
      console.warn('[apiFetch] Session notice warning:', err?.message || err);
    }
    return;
  }

  isSessionUpgradeInProgress = true;

  try {
    // 1. Remove only authentication-related localStorage keys
    const authKeysToRemove = ['token', 'role', 'name', 'admin', 'farmerToken'];
    authKeysToRemove.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch (err) {
        console.warn('[apiFetch] Storage cleanup warning:', err?.message || err);
      }
    });

    // Note: Non-sensitive preferences ('language', 'theme', 'farmer_appearance_mode', 'admin_appearance_mode')
    // are strictly preserved and untouched.

    // 2. Set the session-upgrade notice flag in sessionStorage
    try {
      sessionStorage.setItem('session_upgrade_notice', 'true');
    } catch (err) {
      console.warn('[apiFetch] Session notice warning:', err?.message || err);
    }

    // 3. Dispatch a global custom browser event for in-app listeners
    let handledByListener = false;
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(
          new CustomEvent('session-upgrade-required', {
            detail: {
              reason,
              timestamp: Date.now(),
              markHandled: () => { handledByListener = true; }
            }
          })
        );
      } catch (err) {
        console.warn('[apiFetch] Event dispatch warning:', err?.message || err);
      }
    }

    // 4. Redirect to existing login selection route (fallback if not handled by React Router listener)
    if (!handledByListener && typeof window !== 'undefined' && window.location) {
      window.location.href = '/login';
    }
  } catch (err) {
    console.error('[apiFetch] Error in triggerSessionUpgrade:', err);
  } finally {
    setTimeout(() => {
      isSessionUpgradeInProgress = false;
    }, 2500);
  }
}

/**
 * Enhanced fetch wrapper that inspects responses for SESSION_UPGRADE_REQUIRED
 * and returns the original Response object intact.
 */
export async function apiFetch(input, init = {}) {
  const token = typeof window !== 'undefined' && window.localStorage ? localStorage.getItem('token') : null;
  let headers = init.headers || {};

  if (token) {
    if (typeof Headers !== 'undefined' && headers instanceof Headers) {
      if (!headers.has('Authorization') && !headers.has('authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
        headers.set('x-auth-token', token);
      }
    } else if (Array.isArray(headers)) {
      const hasAuth = headers.some(([k]) => k.toLowerCase() === 'authorization');
      if (!hasAuth) {
        headers = [...headers, ['Authorization', `Bearer ${token}`], ['x-auth-token', token]];
      }
    } else if (typeof headers === 'object') {
      if (!headers['Authorization'] && !headers['authorization']) {
        headers = { ...headers, Authorization: `Bearer ${token}`, 'x-auth-token': token };
      }
    }
  }

  const response = await fetch(input, { ...init, headers });

  // Inspect responses specifically for HTTP 401
  if (response && response.status === 401) {
    try {
      // Clone response to avoid consuming the caller's body stream
      const clone = response.clone();
      const contentType = clone.headers ? clone.headers.get('content-type') : null;

      if (contentType && contentType.includes('application/json')) {
        const body = await clone.json().catch(() => null);
        if (body && body.code === 'SESSION_UPGRADE_REQUIRED') {
          triggerSessionUpgrade(body.code);
        }
      } else {
        const text = await clone.text().catch(() => '');
        if (text && text.includes('SESSION_UPGRADE_REQUIRED')) {
          triggerSessionUpgrade('SESSION_UPGRADE_REQUIRED');
        }
      }
    } catch (inspectErr) {
      console.warn('[apiFetch] Failed to inspect 401 response payload:', inspectErr);
    }
  }

  return response;
}

export default apiFetch;
