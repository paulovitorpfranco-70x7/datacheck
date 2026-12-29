import { DemoHttpClient } from '@/demo/DemoHttpClient';
import { TOKEN_KEY } from '../auth/LocalStorageAuthSessionStorage';
import { AuthenticatedHttpClient } from './AuthenticatedHttpClient';
import { FetchHttpClient } from './FetchHttpClient';
import type { HttpClient } from './HttpClient';

const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** Modo demonstração: a interface roda sozinha, com dados fictícios. */
export const isDemo = import.meta.env.VITE_DEMO === 'true';

/** Sem token: usado só para entrar no sistema. */
export const publicApi: HttpClient = import.meta.env.VITE_DEMO === 'true' ? new DemoHttpClient() : new FetchHttpClient(baseUrl);

/** Cliente das telas, com o token de quem está logado. */
export const api = new AuthenticatedHttpClient(publicApi, () => localStorage.getItem(TOKEN_KEY));
