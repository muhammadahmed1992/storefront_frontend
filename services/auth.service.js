/**
 * services/auth.service.js — login, register, session, logout
 */
import http from './http.js';
import {
  setAuthSession,
  clearAuthSession,
  normalizeUser,
} from '../utils/auth.js';

const AuthService = {
  /**
   * POST /api/auth/login
   * @returns {{ token, user, message }}
   */
  async login(email, password) {
    const data = await http.post('/api/auth/login', { email, password });
    const token = data?.token;
    const user = normalizeUser(data?.user);
    if (!token || !user) {
      throw new Error('Login succeeded but session data was incomplete.');
    }
    setAuthSession({ token, user });
    return { token, user, message: data?.message };
  },

  /**
   * POST /api/auth/register — always creates customer role
   */
  async register({ email, password, firstName, lastName }) {
    return http.post('/api/auth/register', {
      email,
      password,
      firstName,
      lastName,
    });
  },

  async verifyEmail(email, otp) {
    return http.post('/api/auth/verify-email', { email, otp });
  },

  async resendVerification(email) {
    return http.post('/api/auth/resend-verification', { email });
  },

  /** GET /api/auth/me — requires stored JWT */
  async me() {
    const user = normalizeUser(await http.get('/api/auth/me'));
    if (!user) throw new Error('Not authenticated');
    const token = localStorage.getItem('pharma_token');
    if (token) setAuthSession({ token, user });
    return user;
  },

  /** POST /api/auth/logout */
  async logout() {
    try {
      await http.post('/api/auth/logout');
    } catch {
      // clear local session even if API fails
    }
    clearAuthSession();
  },

  clearAuthSession,
};

export default AuthService;
