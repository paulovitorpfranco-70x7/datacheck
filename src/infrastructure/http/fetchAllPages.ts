import type { HttpClient } from './HttpClient';

const PAGE_SIZE = 100; // máximo aceito pela API

interface Page<T> {
    data: T[];
    meta: { totalPages: number };
}

/**
 * Lê uma listagem paginada até o fim, para que busca, contadores e exportação
 * valham para todos os registros, e não só para a primeira página.
 */
export async function fetchAllPages<T>(client: HttpClient, path: string, filters: Record<string, string> = {}): Promise<T[]> {
    const readPage = async (page: number) => {
        const query = new URLSearchParams({ ...filters, page: String(page), limit: String(PAGE_SIZE) });
        const { data } = await client.request<Page<T>>({ method: 'GET', url: `${path}?${query}` });
        return data;
    };

    const first = await readPage(1);
    const items = [...first.data];
    for (let page = 2; page <= first.meta.totalPages; page++) {
        items.push(...(await readPage(page)).data);
    }
    return items;
}
