/**
 * AuthCompositionProvider
 *
 * Composition Bridge for Auth module.
 * Connects Infrastructure + Application + Presentation.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Composition Root
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Instanciar dependências de Auth
 * - Conectar camadas
 * - Injetar use-cases no AuthProvider
 *
 * NÃO contém:
 * - Lógica de UI
 * - fetch direto
 * - localStorage direto
 */

import { ReactNode } from 'react';

// Application - Use Cases
import { LoginUseCase } from '../../application/auth/use-cases/LoginUseCase';
import { LoadSessionUseCase } from '../../application/auth/use-cases/LoadSessionUseCase';
import { LogoutUseCase } from '../../application/auth/use-cases/LogoutUseCase';

// Infrastructure - Adapters
import { AuthHttpAdapter } from '../../infrastructure/auth/AuthHttpAdapter';
import { LocalStorageAuthSessionStorage } from '../../infrastructure/auth/LocalStorageAuthSessionStorage';
import type { HttpClient } from '../../infrastructure/http/HttpClient';

// Presentation - Provider
import { AuthProvider } from '../contexts/AuthContext';

/**
 * Props for AuthCompositionProvider.
 */
interface AuthCompositionProviderProps {
    children: ReactNode;
    httpClient: HttpClient;
}

/**
 * Composition Bridge for Auth module.
 * Instantiates all Auth dependencies and injects them into AuthProvider.
 */
export function AuthCompositionProvider({
    children,
    httpClient,
}: AuthCompositionProviderProps) {
    // ═══════════════════════════════════════════════════════════
    // Infrastructure Adapters
    // ═══════════════════════════════════════════════════════════
    const authApi = new AuthHttpAdapter(httpClient, '');
    const sessionStorage = new LocalStorageAuthSessionStorage();

    // ═══════════════════════════════════════════════════════════
    // Application Use Cases
    // ═══════════════════════════════════════════════════════════
    const loginUseCase = new LoginUseCase(authApi, sessionStorage);
    const loadSessionUseCase = new LoadSessionUseCase(sessionStorage);
    const logoutUseCase = new LogoutUseCase(sessionStorage);

    // ═══════════════════════════════════════════════════════════
    // Inject into Presentation Provider
    // ═══════════════════════════════════════════════════════════
    return (
        <AuthProvider
            loginUseCase={loginUseCase}
            loadSessionUseCase={loadSessionUseCase}
            logoutUseCase={logoutUseCase}
        >
            {children}
        </AuthProvider>
    );
}
