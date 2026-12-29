/**
 * Auth Context
 *
 * React Context para gerenciar estado de autenticação.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Presentation Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Este contexto é PURO — não conhece:
 * - localStorage
 * - fetch / HTTP
 * - Endpoints ou URLs
 *
 * Toda lógica de infraestrutura é delegada aos Use Cases injetados.
 */

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Application - Use Cases (para tipagem das props)
import type { LoginUseCase } from '../../application/auth/use-cases/LoginUseCase';
import type { LoadSessionUseCase } from '../../application/auth/use-cases/LoadSessionUseCase';
import type { LogoutUseCase } from '../../application/auth/use-cases/LogoutUseCase';

export type UserRole = 'employee' | 'store_manager' | 'supervisor' | 'system_admin';

export interface AuthUser {
    id: string;
    name: string;
    cpf: string;
    matricula?: string | null;
    role: UserRole;
    roleLabel: string;
    active: boolean;
}

interface AuthContextType {
    user: AuthUser | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (identifier: string, password: string) => Promise<void>;
    logout: () => void;
    isManager: () => boolean;
    isAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Dependências obrigatórias do AuthProvider.
 */
export interface AuthProviderDeps {
    loginUseCase: LoginUseCase;
    loadSessionUseCase: LoadSessionUseCase;
    logoutUseCase: LogoutUseCase;
}

/**
 * Props do AuthProvider.
 */
interface AuthProviderProps extends AuthProviderDeps {
    children: ReactNode;
}

export function AuthProvider({
    children,
    loginUseCase,
    loadSessionUseCase,
    logoutUseCase,
}: AuthProviderProps) {
    // ═══════════════════════════════════════════════════════════
    // Validação de dependências obrigatórias
    // ═══════════════════════════════════════════════════════════
    if (!loginUseCase) {
        throw new Error('AuthProvider: loginUseCase not provided');
    }
    if (!loadSessionUseCase) {
        throw new Error('AuthProvider: loadSessionUseCase not provided');
    }
    if (!logoutUseCase) {
        throw new Error('AuthProvider: logoutUseCase not provided');
    }

    const [user, setUser] = useState<AuthUser | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // ═══════════════════════════════════════════════════════════
    // Bootstrap: carregar sessão via use-case
    // ═══════════════════════════════════════════════════════════
    useEffect(() => {
        const loadSession = async () => {
            try {
                const session = await loadSessionUseCase.execute();
                if (session) {
                    setToken(session.token);
                    setUser(session.user as AuthUser);
                }
            } catch (error) {
                console.error('Failed to load session:', error);
            } finally {
                setIsLoading(false);
            }
        };
        loadSession();
    }, [loadSessionUseCase]);

    // ═══════════════════════════════════════════════════════════
    // Login via use-case
    // ═══════════════════════════════════════════════════════════
    const login = async (identifier: string, password: string) => {
        const result = await loginUseCase.execute({ identifier, password });
        setToken(result.token);
        setUser(result.user as AuthUser);
    };

    // ═══════════════════════════════════════════════════════════
    // Logout via use-case
    // ═══════════════════════════════════════════════════════════
    const logout = async () => {
        await logoutUseCase.execute();
        setToken(null);
        setUser(null);
    };

    // ═══════════════════════════════════════════════════════════
    // Helpers de role (preservados)
    // ═══════════════════════════════════════════════════════════
    const isManager = () => {
        return user?.role === 'supervisor' || user?.role === 'store_manager';
    };

    const isAdmin = () => {
        return user?.role === 'supervisor' || user?.role === 'system_admin';
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: !!token,
                isLoading,
                login,
                logout,
                isManager,
                isAdmin,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

