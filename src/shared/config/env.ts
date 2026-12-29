/**
 * Environment configuration
 * Provides type-safe access to environment variables
 */

interface EnvConfig {
    // API Configuration
    apiUrl: string;
    apiTimeout: number;

    // App Configuration
    appName: string;
    appVersion: string;

    // Feature Flags
    enableMockData: boolean;
    enableDebug: boolean;

    // Authentication
    tokenStorageKey: string;
    refreshTokenStorageKey: string;

    // Environment
    isDevelopment: boolean;
    isProduction: boolean;
}

/**
 * Parse environment variable as boolean
 */
function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
    if (!value) return defaultValue;
    return value.toLowerCase() === 'true';
}

/**
 * Parse environment variable as number
 */
function parseNumber(value: string | undefined, defaultValue: number): number {
    if (!value) return defaultValue;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Environment configuration object
 */
export const env: EnvConfig = {
    // API Configuration
    apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    apiTimeout: parseNumber(import.meta.env.VITE_API_TIMEOUT, 10000),

    // App Configuration
    appName: import.meta.env.VITE_APP_NAME || 'DataCheck',
    appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',

    // Feature Flags
    enableMockData: parseBoolean(import.meta.env.VITE_ENABLE_MOCK_DATA, true),
    enableDebug: parseBoolean(import.meta.env.VITE_ENABLE_DEBUG, false),

    // Authentication
    tokenStorageKey: import.meta.env.VITE_TOKEN_STORAGE_KEY || 'datacheck_token',
    refreshTokenStorageKey: import.meta.env.VITE_REFRESH_TOKEN_STORAGE_KEY || 'datacheck_refresh_token',

    // Environment
    isDevelopment: import.meta.env.DEV,
    isProduction: import.meta.env.PROD,
};

/**
 * Validate required environment variables
 */
function validateEnv(): void {
    const required: (keyof EnvConfig)[] = ['apiUrl', 'appName'];

    for (const key of required) {
        if (!env[key]) {
            throw new Error(`Missing required environment variable: ${key}`);
        }
    }
}

// Validate on module load
validateEnv();

/**
 * Log environment configuration in development
 */
if (env.isDevelopment && env.enableDebug) {
    console.log('🔧 Environment Configuration:', env);
}
