export interface AuthUser {
    id: string;
    phone: string;
    age?: number;
    role?: string;
    name: string;
}

export interface AuthState {
    user: AuthUser | null;
    loading: boolean;
    initializing: boolean;
    error: string | null;
}