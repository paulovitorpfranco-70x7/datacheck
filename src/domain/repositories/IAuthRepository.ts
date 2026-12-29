import type { User } from '../entities/User';

/**
 * Auth Repository Interface
 * Defines the contract for authentication and user management operations
 */
export interface IAuthRepository {
    /**
     * Login with credentials
     */
    login(credentials: LoginCredentials): Promise<AuthResponse>;

    /**
     * Logout current user
     */
    logout(): Promise<void>;

    /**
     * Refresh access token
     */
    refreshToken(refreshToken: string): Promise<AuthResponse>;

    /**
     * Get current authenticated user
     */
    getCurrentUser(): Promise<User | null>;

    /**
     * Register a new user (admin only)
     */
    register(userData: RegisterUserDTO): Promise<User>;

    /**
     * Update user profile
     */
    updateProfile(userId: string, data: UpdateProfileDTO): Promise<User>;

    /**
     * Change password
     */
    changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void>;
}

/**
 * DTOs and Types
 */
export interface LoginCredentials {
    email: string;
    password: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface RegisterUserDTO {
    email: string;
    password: string;
    name: string;
    role: User['role'];
}

export interface UpdateProfileDTO {
    name?: string;
    avatar?: string;
}
