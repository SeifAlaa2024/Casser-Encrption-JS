/**
 * auth.js
 * -------
 * Handles all authentication logic for index.html (login) and
 * register.html (registration).
 *
 * Responsibilities:
 *  - Submit credentials to the API via fetch()
 *  - Store the returned JWT token in localStorage
 *  - Redirect to dashboard.html on success
 *  - Display inline error / success alerts
 *  - Guard: if already logged in, skip auth pages and redirect straight to dashboard
 */

'use strict';

// ── Constants ────────────────────────────────────────────────
const API_BASE    = '/api';
const TOKEN_KEY   = 'secureMsg_token';
const USER_KEY    = 'secureMsg_user';

// ── Guard: redirect logged-in users away from auth pages ─────
(function guardAuthPages() {
  if (localStorage.getItem(TOKEN_KEY)) {
    window.location.replace('dashboard.html');
  }
})();

// ── Helpers ──────────────────────────────────────────────────

/**
 * Show an inline alert inside a container element.
 * @param {string} containerId  - ID of the alert <div>
 * @param {'success'|'error'} type
 * @param {string} message
 */
function showAlert(containerId, type, message) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const icon = type === 'success' ? '✅' : '⚠️';
  el.className = `alert alert-${type}`;
  el.innerHTML = `<span>${icon}</span> ${escapeHtml(message)}`;
  el.style.display = 'flex';
}

/** Hide an alert container */
function hideAlert(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.style.display = 'none';
}

/** Set a button into loading state */
function setLoading(btnId, textId, loading, defaultText) {
  const btn  = document.getElementById(btnId);
  const span = document.getElementById(textId);
  if (!btn || !span) return;
  btn.disabled = loading;
  span.innerHTML = loading
    ? '<span class="spinner"></span> Please wait…'
    : defaultText;
}

/** Minimal HTML escaping to prevent XSS in alert messages */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Login Logic ──────────────────────────────────────────────

const loginForm = document.getElementById('login-form');

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('login-alert');

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    // Basic client-side validation
    if (!username || username.length < 3) {
      return showAlert('login-alert', 'error', 'Username must be at least 3 characters.');
    }
    if (!password || password.length < 6) {
      return showAlert('login-alert', 'error', 'Password must be at least 6 characters.');
    }

    setLoading('login-btn', 'login-btn-text', true, 'Sign In');

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Store the JWT token and user info in localStorage
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));

        showAlert('login-alert', 'success', `Welcome back, ${data.user.username}! Redirecting…`);

        // Brief delay so the user sees the success message, then redirect
        setTimeout(() => {
          window.location.replace('dashboard.html');
        }, 700);
      } else {
        // Server returned a non-2xx response with an error message
        showAlert('login-alert', 'error', data.message || 'Login failed. Please try again.');
        setLoading('login-btn', 'login-btn-text', false, 'Sign In');
      }
    } catch (err) {
      // Network or unexpected error
      console.error('[Auth] Login error:', err);
      showAlert('login-alert', 'error', 'Cannot connect to the server. Is it running?');
      setLoading('login-btn', 'login-btn-text', false, 'Sign In');
    }
  });
}

// ── Register Logic ───────────────────────────────────────────

const registerForm = document.getElementById('register-form');

if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('register-alert');

    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm  = document.getElementById('reg-confirm').value;

    // Client-side validation
    if (!username || username.length < 3) {
      return showAlert('register-alert', 'error', 'Username must be at least 3 characters.');
    }
    if (!password || password.length < 6) {
      return showAlert('register-alert', 'error', 'Password must be at least 6 characters.');
    }
    if (password !== confirm) {
      return showAlert('register-alert', 'error', 'Passwords do not match.');
    }

    setLoading('register-btn', 'register-btn-text', true, 'Create Account');

    try {
      const response = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        showAlert(
          'register-alert',
          'success',
          'Account created successfully! Redirecting to login…'
        );

        // Clear the form
        registerForm.reset();

        // Redirect to login page after a short delay
        setTimeout(() => {
          window.location.replace('index.html');
        }, 1200);
      } else {
        showAlert('register-alert', 'error', data.message || 'Registration failed. Please try again.');
        setLoading('register-btn', 'register-btn-text', false, 'Create Account');
      }
    } catch (err) {
      console.error('[Auth] Register error:', err);
      showAlert('register-alert', 'error', 'Cannot connect to the server. Is it running?');
      setLoading('register-btn', 'register-btn-text', false, 'Create Account');
    }
  });
}
