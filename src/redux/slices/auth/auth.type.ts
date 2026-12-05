export interface AuthUser {
    id: string;
    name: string;
    phone: string; // "+91XXXXXXXXXX"
    age: number;
    role: 'user' | 'admin';
    createdAt: string;
}

export interface AuthState {
    user: AuthUser | null;
    loading: boolean;
    initializing: boolean;
    error: string | null;
}
