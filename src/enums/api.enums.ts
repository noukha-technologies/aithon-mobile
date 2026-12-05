export const API_ENDPOINTS = {
  AUTH: {
    OTP_REQUEST: '/auth/otp/request',
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  PATIENTS: '/patients',
  SESSIONS: '/sessions',
  DOCUMENTS: '/documents',
  FACTS: '/facts',
  SHARE: '/share',
};

// Auth endpoints that must NOT get an Authorization header or trigger a token refresh.
export const PUBLIC_AUTH_ENDPOINTS = [
  API_ENDPOINTS.AUTH.OTP_REQUEST,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REFRESH,
];

// Storage keys for tokens (read by the axios interceptor).
export const TOKEN_KEYS = {
  ACCESS: 'AccessToken',
  REFRESH: 'RefreshToken',
};
