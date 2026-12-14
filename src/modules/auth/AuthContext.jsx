import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const USERS_KEY = 'mg_users';
const SESSION_KEY = 'mg_session';
const TOKEN_KEY = 'mg_token';
const API_USER_KEY = 'mg_api_user';
const API = import.meta.env.VITE_API_URL;
const AuthContext = createContext(null);

function read(store, key) {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}
function write(store, key, value) {
  try {
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {}
}
const getUsers = () => {
  try {
    return JSON.parse(read(localStorage, USERS_KEY)) ?? [];
  } catch {
    return [];
  }
};
const publicUser = (u) =>
  u ? { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt } : null;

async function request(path, { method = 'GET', body, token } = {}) {
  try {
    const res = await fetch(API + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, data }
      : { ok: false, status: res.status, error: data.message ?? 'Помилка сервера' };
  } catch {
    return { ok: false, error: 'Сервер недоступний. Запустіть: node server/index.js' };
  }
}

const readToken = () => read(localStorage, TOKEN_KEY) ?? read(sessionStorage, TOKEN_KEY);

function readApiSession() {
  try {
    return readToken() ? JSON.parse(read(localStorage, API_USER_KEY)) : null;
  } catch {
    return null;
  }
}

function readSession() {
  if (API) return readApiSession();
  const id = read(localStorage, SESSION_KEY) ?? read(sessionStorage, SESSION_KEY);
  return publicUser(getUsers().find((u) => u.id === id));
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + password);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  // API-режим: перевіряємо токен на сервері (GET /auth/me)
  useEffect(() => {
    const token = API && readToken();
    if (!token) return;
    request('/auth/me', { token }).then((r) => {
      if (r.ok) setUser(r.data.user);
      else if (r.status === 401) {
        [TOKEN_KEY, API_USER_KEY].forEach((k) => {
          write(localStorage, k, null);
          write(sessionStorage, k, null);
        });
        setUser(null);
      }
    });
  }, []);

  const startApiSession = useCallback((data, remember) => {
    write(localStorage, TOKEN_KEY, remember ? data.token : null);
    write(sessionStorage, TOKEN_KEY, remember ? null : data.token);
    write(localStorage, API_USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  }, []);

  const startSession = useCallback((account, remember) => {
    write(localStorage, SESSION_KEY, remember ? account.id : null);
    write(sessionStorage, SESSION_KEY, remember ? null : account.id);
    setUser(publicUser(account));
  }, []);

  const register = useCallback(
    async ({ name, email, password }) => {
      if (API) {
        const r = await request('/auth/register', {
          method: 'POST',
          body: { name: name.trim(), email: email.trim().toLowerCase(), password },
        });
        if (!r.ok) return { ok: false, error: r.error };
        startApiSession(r.data, true);
        return { ok: true };
      }
      const users = getUsers();
      const normalized = email.trim().toLowerCase();
      if (users.some((u) => u.email === normalized)) {
        return { ok: false, error: 'Акаунт з таким email уже існує' };
      }
      const salt = crypto.randomUUID();
      const account = {
        id: crypto.randomUUID(),
        name: name.trim(),
        email: normalized,
        salt,
        hash: await hashPassword(password, salt),
        createdAt: new Date().toISOString(),
      };
      write(localStorage, USERS_KEY, JSON.stringify([...users, account]));
      startSession(account, true);
      return { ok: true };
    },
    [startSession, startApiSession],
  );

  const login = useCallback(
    async ({ email, password, remember }) => {
      if (API) {
        const r = await request('/auth/login', {
          method: 'POST',
          body: { email: email.trim().toLowerCase(), password },
        });
        if (!r.ok) return { ok: false, error: r.error };
        startApiSession(r.data, remember);
        return { ok: true };
      }
      const account = getUsers().find((u) => u.email === email.trim().toLowerCase());
      const ok = account && (await hashPassword(password, account.salt)) === account.hash;
      if (!ok) return { ok: false, error: 'Невірний email або пароль' };
      startSession(account, remember);
      return { ok: true };
    },
    [startSession, startApiSession],
  );

  const logout = useCallback(() => {
    if (API) {
      request('/auth/logout', { method: 'POST', token: readToken() });
      [TOKEN_KEY, API_USER_KEY].forEach((k) => {
        write(localStorage, k, null);
        write(sessionStorage, k, null);
      });
      setUser(null);
      return;
    }
    write(localStorage, SESSION_KEY, null);
    write(sessionStorage, SESSION_KEY, null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, register, login, logout }), [user, register, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth має використовуватись всередині AuthProvider');
  return ctx;
}
