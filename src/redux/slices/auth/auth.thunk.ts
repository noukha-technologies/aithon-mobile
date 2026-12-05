import { createAsyncThunk } from '@reduxjs/toolkit';
import { AuthUser } from './auth.type';
import { clearStorage } from '@utils/storage';
import authService, { clearTokens, getErrorMessage } from '@api/auth/auth.service';

export const login = createAsyncThunk<
    AuthUser,
    { phone: string; password: string },
    { rejectValue: string }
> (
    'auth/login',
    async ({ phone, password }, { rejectWithValue }) => {
        try {
            return await authService.login({ phone: phone.trim(), password });
        } catch (error: any) {
            return rejectWithValue(getErrorMessage(error, 'Login failed'));
        }
    }
);

export const register = createAsyncThunk<
    AuthUser,
    { name: string; phone: string; age: number; password: string },
    { rejectValue: string }
> (
    'auth/register',
    async ({ name, phone, age, password }, { rejectWithValue }) => {
        try {
            return await authService.register({ name: name.trim(), phone: phone.trim(), age, password });
        } catch (error: any) {
            return rejectWithValue(getErrorMessage(error, 'Sign up failed'));
        }
    }
);

export const logout = createAsyncThunk<void, { skipServer?: boolean } | void, { rejectValue: string }>(
    'auth/logout',
    async (options) => {
        try {
            if (options && options.skipServer) {
                // Session already expired: nothing to cancel on the server.
                await clearTokens();
            } else {
                await authService.logout();
            }
        } catch (error: any) {
            // Even if the server call fails, the user is logged out on this device.
            console.log('[Auth] Logout server call failed:', error?.message || error);
        } finally {
            clearStorage();
        }
    }
);

export const initializeAuth = createAsyncThunk<
    AuthUser | null,
    void,
    { rejectValue: string }
> (
    'auth/initialize',
    async (_, { rejectWithValue }) => {
        try {
            // Note: Redux Persist with MMKV handles rehydration automatically.
            // Use this thunk for additional checks like token validation if needed.
            return null;
        } catch (error: any) {
            return rejectWithValue(error.message || 'Initialization failed');
        }
    }
);
