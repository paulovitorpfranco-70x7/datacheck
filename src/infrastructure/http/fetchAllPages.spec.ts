import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from './HttpClient';
import { fetchAllPages } from './fetchAllPages';

describe('fetchAllPages', () => {
    it('junta todas as páginas, na ordem', async () => {
        const request = vi.fn(async ({ url }: { url: string }) => {
            const page = Number(new URLSearchParams(url.split('?')[1]).get('page'));
            return { statusCode: 200, data: { data: [`item ${page}`], meta: { totalPages: 3 } } };
        });

        const items = await fetchAllPages({ request } as unknown as HttpClient, '/batches', { isExternal: 'false' });

        expect(items).toEqual(['item 1', 'item 2', 'item 3']);
        expect(request).toHaveBeenNthCalledWith(1, { method: 'GET', url: '/batches?isExternal=false&page=1&limit=100' });
    });
});
