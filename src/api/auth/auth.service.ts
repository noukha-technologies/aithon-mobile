import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '@api/interceptor';
import { API_ENDPOINTS, TOKEN_KEYS } from '@constants/api.enums';
import { AuthUser } from '@redux/slices/auth/auth.type';
import { AuthResponse, LoginPayload, RegisterPayload } from './auth.types';

export const saveTokens = async (accessToken: string, refreshToken: string) => {
  await AsyncStorage.multiSet([
    [TOKEN_KEYS.ACCESS, accessToken],
    [TOKEN_KEYS.REFRESH, refreshToken],
  ]);
};

export const clearTokens = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEYS.ACCESS, TOKEN_KEYS.REFRESH]);
};

// Turns an axios error into a message the user can read.
export const getErrorMessage = (error: any, fallback: string): string => {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage) {
    return serverMessage;
  }
  if (!error?.response) {
    return 'Cannot reach the server. Check your internet connection.';
  }
  return fallback;
};

const authService = {
  // Step 1 of login and sign up. The OTP is simulated for now (always 1234, no SMS): `simulated` is true then.
  requestOtp: async (phone: string): Promise<{ simulated: boolean }> => {
    const response = await api.post(API_ENDPOINTS.AUTH.OTP_REQUEST, { phone });
    return { simulated: !!response.data?.data?.simulated };
  },

  register: async (payload: RegisterPayload): Promise<AuthUser> => {
    const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, payload);
    const data: AuthResponse = response.data.data;
    await saveTokens(data.access_token, data.refresh_token);
    return data.user;
  },

  login: async (payload: LoginPayload): Promise<AuthUser> => {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, payload);
    const data: AuthResponse = response.data.data;
    await saveTokens(data.access_token, data.refresh_token);
    return data.user;
  },

  me: async (): Promise<AuthUser> => {
    const response = await api.get(API_ENDPOINTS.AUTH.ME);
    return response.data.data.user;
  },

  // Tells the server to cancel the refresh tokens, then removes them locally.
  // Local tokens are always cleared, even if the server call fails.
  logout: async (): Promise<void> => {
    try {
      await api.post(API_ENDPOINTS.AUTH.LOGOUT);
    } finally {
      await clearTokens();
    }
  },
};

export default authService;
