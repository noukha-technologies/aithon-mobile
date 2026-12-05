import { AuthUser } from '@redux/slices/auth/auth.type';

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface AuthResponse extends AuthTokens {
  user: AuthUser;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  age: number;
  password: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
}
