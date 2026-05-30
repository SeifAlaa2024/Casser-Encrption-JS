/**
 * dashboard.js
 * ------------
 * Powers the main dashboard page (dashboard.html).
 *
 * Responsibilities:
 *  - Guard: unauthenticated users are sent back to index.html
 *  - Render the logged-in username in the navbar
 *  - Populate the recipient <select> dropdown via GET /api/users
 *  - Fetch & render decrypted messages via GET /api/messages
 *  - Handle send-message form submission via POST /api/send-message
 *  - Show live Caesar cipher preview while typing
 *  - Toast notifications for success / error feedback
 *  - Logout: clear localStorage and redirect to login
 */

'use strict';

// ── Constants ────────────────────────────────────────────────
const API_BASE  = '/api';
const TOKEN_KEY = 'secureMsg_token';
const USER_KEY  = 'secureMsg_user';

// ── Auth Guard ───────────────────────────────────────────────
const token = localStorage.getItem(TOKEN_KEY);
const user  = JSON.parse(localStorage.getItem(USER_KEY) || 'null');

if (!token || !user) {
  // Not logged in — redirect immediately
  window.location.replace('index.html');
}

// ── Shared fetch helper with JWT header ──────────────────────
/**
 * Authenticated fetch wrapper. Automatically attaches the JWT
 * Authorization header and parses JSON responses.
 *
 * @param {string} path   - API path e.g. '/api/messages'
 * @param {object} [opts] - Optional fetch options (method, body, etc.)
 * @returns {Promise<{ok: boolean, status: number, data: object}>}
 */
async function apiFetch(path, opts = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...(opts.headers || {}),
  };

  const response = await fetch(path, { ...opts, headers });

  // If 401, the token has expired → force logout
  if (response.status === 401) {
    logout();
    return { ok: false, status: 401, data: {} };
  }

  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

// ── Toast Notifications ──────────────────────────────────────
/**
 * Show a temporary toast notification.
 * @param {'success'|'error'} type
 * @param {string} message
 * @param {number} [duration=3500] - ms before auto-dismiss
 */
function showToast(type, message, duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icon = type === 'success' ? '✅' : '❌';
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span>${icon}</span> ${escapeHtml(message)}`;
  container.appendChild(toast);

  // Auto-remove with fade-out animation
  setTimeout(() => {
    toast.classList.add('hiding');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
}

/** Minimal HTML escaping */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Inline alert inside the send card ───────────────────────
function showSendAlert(type, message) {
  const el = document.getElementById('send-alert');
  if (!el) return;
  const icon = type === 'success' ? '✅' : '⚠️';
  el.className = `alert alert-${type}`;
  el.innerHTML = `<span>${icon}</span> ${escapeHtml(message)}`;
  el.style.display = 'flex';
}

function hideSendAlert() {
  const el = document.getElementById('send-alert');
  if (el) el.style.display = 'none';
}

// ── Logout ───────────────────────────────────────────────────
function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.replace('index.html');
}

document.getElementById('logout-btn')?.addEventListener('click', logout);

// ── Render User Info in Navbar ───────────────────────────────
(function initNavbar() {
  if (!user) return;

  const navUsername = document.getElementById('nav-username');
  const userAvatar  = document.getElementById('user-avatar');

  if (navUsername) navUsername.textContent = user.username;
  if (userAvatar)  userAvatar.textContent  = user.username.charAt(0).toUpperCase();
})();

// ── Caesar Cipher (client-side) for live preview ─────────────
/**
 * Client-side Caesar encrypt — mirrors the backend caesar.js logic.
 * Used only for the live preview; the server re-encrypts on send.
 */
function caesarEncrypt(message, shift) {
  const normalizedShift = ((shift % 26) + 26) % 26;

  return message.split('').map((char) => {
    if (char >= 'A' && char <= 'Z') {
      return shiftChar(char, normalizedShift, 65, 26);
    } else if (char >= 'a' && char <= 'z') {
      return shiftChar(char, normalizedShift, 97, 26);
    } else if (char >= '0' && char <= '9') {
      return shiftChar(char, normalizedShift, 48, 10);
    }
    return char;
  }).join('');
}

function shiftChar(char, shift, base, modulus) {
  const index = char.charCodeAt(0) - base;
  const shiftedIndex = ((index + shift) % modulus + modulus) % modulus;
  return String.fromCharCode(shiftedIndex + base);
}

// ── Live Cipher Preview ──────────────────────────────────────
const messageInput     = document.getElementById('message-input');
const shiftInput       = document.getElementById('shift-input');
const cipherPreviewGrp = document.getElementById('cipher-preview-group');
const cipherPreviewTxt = document.getElementById('cipher-preview-text');

function updateCipherPreview() {
  const text  = messageInput?.value || '';
  const shift = parseInt(shiftInput?.value, 10) || 3;

  if (text.trim().length === 0) {
    if (cipherPreviewGrp) cipherPreviewGrp.style.display = 'none';
    return;
  }

  const encrypted = caesarEncrypt(text, shift);
  if (cipherPreviewGrp) cipherPreviewGrp.style.display = 'block';
  if (cipherPreviewTxt) cipherPreviewTxt.textContent = encrypted;
}

messageInput?.addEventListener('input', updateCipherPreview);
shiftInput?.addEventListener('input', updateCipherPreview);

// ── Load Recipients ──────────────────────────────────────────
async function loadRecipients() {
  const select = document.getElementById('recipient-select');
  if (!select) return;

  try {
    const { ok, data } = await apiFetch(`${API_BASE}/users`);

    if (!ok) {
      showToast('error', 'Failed to load users list.');
      return;
    }

    // Remove existing options except the placeholder
    while (select.options.length > 1) select.remove(1);

    if (!data.users || data.users.length === 0) {
      const opt = document.createElement('option');
      opt.disabled = true;
      opt.textContent = '— No other users yet —';
      select.appendChild(opt);
      return;
    }

    data.users.forEach((u) => {
      const opt = document.createElement('option');
      opt.value = u.username;
      opt.textContent = u.username;
      select.appendChild(opt);
    });
  } catch (err) {
    console.error('[Dashboard] Load recipients error:', err);
    showToast('error', 'Network error loading users.');
  }
}

// ── Load Messages ────────────────────────────────────────────
async function loadMessages() {
  const container   = document.getElementById('messages-container');
  const countBadge  = document.getElementById('message-count-badge');
  const refreshBtn  = document.getElementById('refresh-btn');

  if (!container) return;

  // Spinning indicator on refresh button
  if (refreshBtn) refreshBtn.classList.add('spinning');

  try {
    const { ok, data } = await apiFetch(`${API_BASE}/messages`);

    if (!ok) {
      showToast('error', 'Failed to load messages.');
      return;
    }

    const messages = data.messages || [];

    // Update badge
    if (countBadge) {
      countBadge.textContent = `${messages.length} message${messages.length !== 1 ? 's' : ''}`;
    }

    // Empty state
    if (messages.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon" aria-hidden="true">📭</span>
          <p>No messages yet.<br/>Send one to get started!</p>
        </div>`;
      return;
    }

    // Render messages
    container.innerHTML = messages.map((msg) => buildMessageHTML(msg)).join('');

  } catch (err) {
    console.error('[Dashboard] Load messages error:', err);
    showToast('error', 'Network error loading messages.');
  } finally {
    if (refreshBtn) refreshBtn.classList.remove('spinning');
  }
}

/**
 * Build the HTML string for a single message item.
 * Shows: sender, timestamp, decrypted plaintext, ciphertext, and shift.
 *
 * @param {object} msg - Message object from the API
 * @returns {string} HTML string
 */
function buildMessageHTML(msg) {
  const time = new Date(msg.timestamp).toLocaleString(undefined, {
    year:   'numeric',
    month:  'short',
    day:    'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });

  return `
    <article class="message-item" role="listitem">
      <div class="message-meta">
        <div class="message-sender">
          <span class="sender-dot" aria-hidden="true"></span>
          From: <strong>${escapeHtml(msg.sender)}</strong>
        </div>
        <time class="message-time" datetime="${escapeHtml(msg.timestamp)}">${time}</time>
      </div>

      <p class="message-plaintext" aria-label="Decrypted message">${escapeHtml(msg.plaintext)}</p>

      <div class="message-cipher-row">
        <span class="cipher-label">🔒 Cipher:</span>
        <span class="cipher-text" aria-label="Stored ciphertext">${escapeHtml(msg.ciphertext)}</span>
      </div>

      <div>
        <span class="message-shift-badge" aria-label="Shift value used">
          🔢 Shift: ${escapeHtml(String(msg.shift))}
          &nbsp;|&nbsp; ${escapeHtml(msg.encryption_type)}
        </span>
      </div>
    </article>`;
}

// Manual refresh button
document.getElementById('refresh-btn')?.addEventListener('click', () => {
  loadMessages();
});

// ── Send Message ─────────────────────────────────────────────
const sendForm = document.getElementById('send-form');

if (sendForm) {
  sendForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideSendAlert();

    const recipient = document.getElementById('recipient-select').value;
    const message   = document.getElementById('message-input').value.trim();
    const shift     = parseInt(document.getElementById('shift-input').value, 10) || 3;

    // Client-side validation
    if (!recipient) {
      return showSendAlert('error', 'Please select a recipient.');
    }
    if (!message) {
      return showSendAlert('error', 'Message cannot be empty.');
    }
    if (message.length > 2000) {
      return showSendAlert('error', 'Message cannot exceed 2000 characters.');
    }
    if (shift < 1 || shift > 25) {
      return showSendAlert('error', 'Shift must be between 1 and 25.');
    }

    // Disable button during request
    const sendBtn     = document.getElementById('send-btn');
    const sendBtnText = document.getElementById('send-btn-text');
    if (sendBtn)     sendBtn.disabled = true;
    if (sendBtnText) sendBtnText.innerHTML = '<span class="spinner"></span> Encrypting…';

    try {
      const { ok, data } = await apiFetch(`${API_BASE}/send-message`, {
        method: 'POST',
        body: JSON.stringify({
          receiverUsername: recipient,
          message,
          shift,
        }),
      });

      if (ok && data.success) {
        showSendAlert('success', `Message encrypted (shift=${data.debug.shift}) and sent to ${recipient}!`);
        showToast('success', `📨 Message delivered to ${recipient}`);
        sendForm.reset();

        // Hide cipher preview after reset
        if (cipherPreviewGrp) cipherPreviewGrp.style.display = 'none';

        // Reload messages so the sender can verify the ciphertext was stored
        loadMessages();
      } else {
        showSendAlert('error', data.message || 'Failed to send message.');
      }
    } catch (err) {
      console.error('[Dashboard] Send error:', err);
      showSendAlert('error', 'Network error. Could not send message.');
    } finally {
      if (sendBtn)     sendBtn.disabled = false;
      if (sendBtnText) sendBtnText.innerHTML = '🔒 Encrypt &amp; Send';
    }
  });
}

// ── Auto-refresh every 30 seconds ───────────────────────────
setInterval(loadMessages, 30_000);

// ── Initialise on page load ──────────────────────────────────
(async function init() {
  await loadRecipients();
  await loadMessages();
})();
