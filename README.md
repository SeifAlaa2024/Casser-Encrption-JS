# 🔐 Secure Messaging App

A full-stack encrypted messaging web application built with **Node.js + Express**, **SQLite**, and a pure **HTML/CSS/JS** dark-theme frontend.

---

## Features

| Feature | Implementation |
|---|---|
| Password hashing | `bcryptjs` — 10 salt rounds |
| Authentication | JWT (24h expiry) via `jsonwebtoken` |
| Message encryption | Caesar Cipher (shift 1–25) |
| Database | SQLite via `better-sqlite3` |
| Frontend | Vanilla HTML/CSS/JS — dark glassmorphism UI |

---

## Project Structure

```
Security Project/
├── backend/
│   ├── server.js              ← Entry point (HTTP server)
│   ├── app.js                 ← Express app, middleware, routes
│   ├── controllers/
│   │   ├── authController.js  ← register / login
│   │   └── messageController.js ← sendMessage / getMessages / getUsers
│   ├── routes/
│   │   ├── authRoutes.js      ← POST /api/register, POST /api/login
│   │   └── messageRoutes.js   ← POST /api/send-message, GET /api/messages, GET /api/users
│   ├── middleware/
│   │   └── authMiddleware.js  ← JWT verification
│   ├── db/
│   │   └── database.js        ← SQLite init (Users + Messages tables)
│   └── encryption/
│       └── caesar.js          ← encrypt() / decrypt()
├── frontend/
│   ├── index.html             ← Login page
│   ├── register.html          ← Registration page
│   ├── dashboard.html         ← Messaging dashboard
│   ├── css/
│   │   └── style.css          ← Shared dark-theme design system
│   └── js/
│       ├── auth.js            ← Login & register form logic
│       └── dashboard.js       ← Send/receive messages, cipher preview
├── .env                       ← JWT_SECRET, SHIFT_KEY
├── .gitignore
├── package.json
└── messaging.db               ← Auto-created SQLite database
```

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server (production)
npm start

# 3. Or start with auto-reload (development)
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## API Reference

All API endpoints are prefixed with `/api`.

### Auth

| Method | Endpoint | Body | Auth |
|---|---|---|---|
| POST | `/api/register` | `{ username, password }` | ❌ |
| POST | `/api/login` | `{ username, password }` | ❌ |
| GET | `/api/health` | — | ❌ |

### Messages (JWT required — `Authorization: Bearer <token>`)

| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/api/users` | — | List all other users |
| POST | `/api/send-message` | `{ receiverUsername, message, shift? }` | Encrypt & send |
| GET | `/api/messages` | — | Fetch & decrypt inbox |

---

## Security Notes

- **Passwords** are never stored in plaintext — only the bcrypt hash.
- **Messages** are never stored in plaintext — always Caesar-encrypted ciphertext.
- **JWT tokens** are signed with `JWT_SECRET` from `.env` and expire in 24 hours.
- The Caesar cipher is a **symmetric cipher** — the same `shift` value encrypts and decrypts.

---

## Environment Variables (`.env`)

```env
JWT_SECRET=your_super_secret_jwt_key_change_this
SHIFT_KEY=3
PORT=3000
```
