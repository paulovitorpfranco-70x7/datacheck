/**
 * Application constants
 * Centralized location for all application-wide constants
 */

/**
 * Product status thresholds (in days)
 */
export const EXPIRATION_THRESHOLDS = {
    SAFE: 120,      // >= 120 days = green
    WARNING: 46,    // >= 46 days = yellow
    DANGER: 30,     // >= 30 days = red
    // < 30 days = black (expired)
} as const;

/**
 * Status labels for UI display
 */
export const STATUS_LABELS = {
    safe: 'Dentro do prazo',
    warning: 'Atenção',
    danger: 'Retirar',
    expired: 'Vencido',
} as const;

/**
 * Status colors (CSS classes)
 */
export const STATUS_COLORS = {
    safe: 'badge-safe',
    warning: 'badge-warning',
    danger: 'badge-danger',
    expired: 'badge-expired',
} as const;

/**
 * Row colors for table (CSS classes)
 */
export const ROW_COLORS = {
    safe: 'row-safe',
    warning: 'row-warning',
    danger: 'row-danger',
    expired: 'row-expired',
} as const;

/**
 * Pagination defaults
 */
export const PAGINATION = {
    DEFAULT_PAGE_SIZE: 20,
    PAGE_SIZE_OPTIONS: [10, 20, 50, 100],
} as const;

/**
 * API endpoints
 */
export const API_ENDPOINTS = {
    // Auth
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',

    // Products
    PRODUCTS: '/products',
    PRODUCT_BY_ID: (id: string) => `/products/${id}`,
    PRODUCT_BY_EAN: (ean: string) => `/products/ean/${ean}`,

    // Batches
    BATCHES: '/batches',
    BATCH_BY_ID: (id: string) => `/batches/${id}`,
    BATCHES_URGENT: '/batches/urgent',
    BATCHES_STATS: '/batches/stats',

    // Employees
    EMPLOYEES: '/employees',
    EMPLOYEE_BY_ID: (id: string) => `/employees/${id}`,
    EMPLOYEE_STATS: (id: string) => `/employees/${id}/stats`,
    EMPLOYEES_RANKING: '/employees/ranking',
} as const;

/**
 * Local storage keys
 */
export const STORAGE_KEYS = {
    ACCESS_TOKEN: 'datacheck_access_token',
    REFRESH_TOKEN: 'datacheck_refresh_token',
    USER: 'datacheck_user',
    THEME: 'datacheck_theme',
} as const;

/**
 * User roles
 */
export const USER_ROLES = {
    EMPLOYEE: 'employee',
    MANAGER: 'manager',
    ADMIN: 'admin',
} as const;

/**
 * Date formats
 */
export const DATE_FORMATS = {
    DISPLAY: 'dd/MM/yyyy',
    DISPLAY_WITH_TIME: 'dd/MM/yyyy HH:mm',
    API: 'yyyy-MM-dd',
    FULL: "dd 'de' MMMM 'de' yyyy",
} as const;

/**
 * Query keys for React Query
 */
export const QUERY_KEYS = {
    PRODUCTS: 'products',
    PRODUCT: 'product',
    BATCHES: 'batches',
    BATCH: 'batch',
    EMPLOYEES: 'employees',
    EMPLOYEE: 'employee',
    USER: 'user',
    STATS: 'stats',
} as const;

/**
 * Debounce delays (in milliseconds)
 */
export const DEBOUNCE_DELAYS = {
    SEARCH: 300,
    RESIZE: 150,
    SCROLL: 100,
} as const;
