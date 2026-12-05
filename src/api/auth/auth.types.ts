import { AuthUser } from '@redux/slices/auth/auth.type';

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface AuthResponse extends AuthTokens {
  user: AuthUser;
}

// Login and sign up are phone + OTP. Step 1 is POST /auth/otp/request {phone}.
// Backend accepts a 10 digit Indian mobile in most forms and saves it as +91XXXXXXXXXX.
export interface RegisterPayload {
  name: string;
  phone: string;
  age: number;
  otp: string;
}

export interface LoginPayload {
  phone: string;
  otp: string;
}
