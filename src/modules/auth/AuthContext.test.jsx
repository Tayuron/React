import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { seedUser, TEST_USER } from '../../test/utils';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
const setup = () => renderHook(() => useAuth(), { wrapper });
const reg = { name: '  Олена  ', email: '  Olena@Mail.com ', password: 'secret123' };

describe('useAuth', () => {
  it('кидає помилку поза AuthProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);
  });

  it('без сесії user = null', () => {
    const { result } = setup();
    expect(result.current.user).toBeNull();
  });

  it('відновлює сесію з localStorage без приватних полів', () => {
    seedUser();
    const { result } = setup();
    expect(result.current.user).toEqual({
      id: TEST_USER.id,
      name: TEST_USER.name,
      email: TEST_USER.email,
      createdAt: TEST_USER.createdAt,
    });
  });

  it('відновлює сесію з sessionStorage, якщо «запамʼятати» вимкнено', () => {
    localStorage.setItem('mg_users', JSON.stringify([TEST_USER]));
    sessionStorage.setItem('mg_session', TEST_USER.id);
    const { result } = setup();
    expect(result.current.user?.id).toBe(TEST_USER.id);
  });

  it('ігнорує сесію неіснуючого акаунта', () => {
    localStorage.setItem('mg_session', 'ghost');
    const { result } = setup();
    expect(result.current.user).toBeNull();
  });

  it('не падає на пошкоджених даних у сховищі', () => {
    localStorage.setItem('mg_users', '{broken');
    localStorage.setItem('mg_session', 'x');
    const { result } = setup();
    expect(result.current.user).toBeNull();
  });

  describe('register', () => {
    it('створює акаунт, нормалізує email і ім’я, зберігає хеш замість пароля', async () => {
      const { result } = setup();
      let res;
      await act(async () => {
        res = await result.current.register(reg);
      });
      expect(res).toEqual({ ok: true });
      expect(result.current.user).toMatchObject({ name: 'Олена', email: 'olena@mail.com' });

      const [stored] = JSON.parse(localStorage.getItem('mg_users'));
      expect(stored.hash).toMatch(/^[0-9a-f]{64}$/);
      expect(stored.salt).toBeTruthy();
      expect(JSON.stringify(stored)).not.toContain('secret123');
      expect(localStorage.getItem('mg_session')).toBe(stored.id);
    });

    it('відхиляє повторну реєстрацію з тим самим email', async () => {
      const { result } = setup();
      await act(async () => {
        await result.current.register(reg);
      });
      let res;
      await act(async () => {
        res = await result.current.register({ ...reg, email: 'OLENA@mail.com' });
      });
      expect(res.ok).toBe(false);
      expect(res.error).toMatch(/уже існує/);
      expect(JSON.parse(localStorage.getItem('mg_users'))).toHaveLength(1);
    });
  });

  describe('login / logout', () => {
    async function registered() {
      const hook = setup();
      await act(async () => {
        await hook.result.current.register(reg);
      });
      await act(async () => hook.result.current.logout());
      return hook;
    }

    it('входить з правильним паролем і запамʼятовує сесію в localStorage', async () => {
      const { result } = await registered();
      let res;
      await act(async () => {
        res = await result.current.login({
          email: 'olena@mail.com',
          password: 'secret123',
          remember: true,
        });
      });
      expect(res).toEqual({ ok: true });
      expect(result.current.user.email).toBe('olena@mail.com');
      expect(localStorage.getItem('mg_session')).toBe(result.current.user.id);
      expect(sessionStorage.getItem('mg_session')).toBeNull();
    });

    it('без «запамʼятати мене» тримає сесію лише в sessionStorage', async () => {
      const { result } = await registered();
      await act(async () => {
        await result.current.login({
          email: 'olena@mail.com',
          password: 'secret123',
          remember: false,
        });
      });
      expect(localStorage.getItem('mg_session')).toBeNull();
      expect(sessionStorage.getItem('mg_session')).toBe(result.current.user.id);
    });

    it('email нечутливий до регістру та пробілів', async () => {
      const { result } = await registered();
      let res;
      await act(async () => {
        res = await result.current.login({ email: '  OLENA@MAIL.COM ', password: 'secret123' });
      });
      expect(res.ok).toBe(true);
    });

    it('відхиляє невірний пароль', async () => {
      const { result } = await registered();
      let res;
      await act(async () => {
        res = await result.current.login({ email: 'olena@mail.com', password: 'wrong' });
      });
      expect(res).toEqual({ ok: false, error: 'Невірний email або пароль' });
      expect(result.current.user).toBeNull();
    });

    it('відхиляє невідомий email', async () => {
      const { result } = setup();
      let res;
      await act(async () => {
        res = await result.current.login({ email: 'no@one.com', password: 'x' });
      });
      expect(res.ok).toBe(false);
    });

    it('logout очищає користувача та обидва сховища сесії', async () => {
      const { result } = setup();
      await act(async () => {
        await result.current.register(reg);
      });
      expect(result.current.user).not.toBeNull();
      act(() => result.current.logout());
      expect(result.current.user).toBeNull();
      expect(localStorage.getItem('mg_session')).toBeNull();
      expect(sessionStorage.getItem('mg_session')).toBeNull();
    });
  });

  it('працює, коли сховище кидає помилки', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const { result } = setup();
    expect(result.current.user).toBeNull();
    let res;
    await act(async () => {
      res = await result.current.register(reg);
    });
    expect(res.ok).toBe(true);
    expect(result.current.user.email).toBe('olena@mail.com');
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
  });
});
