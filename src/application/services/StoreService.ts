import type { HttpClient } from '@/infrastructure/http/HttpClient';

export interface Store {
    id: string;
    name: string;
    active: boolean;
}

export class StoreService {
    constructor(private readonly httpClient: HttpClient) { }

    async list(): Promise<Store[]> {
        const response = await this.httpClient.request<{ success: boolean; data: Store[] }>({
            method: 'GET',
            url: '/stores',
        });

        return response.data.data;
    }

    async create(name: string): Promise<Store> {
        const response = await this.httpClient.request<{ success: boolean; data: Store }>({
            method: 'POST',
            url: '/stores',
            body: { name },
        });

        return response.data.data;
    }

    async update(id: string, data: { name?: string; active?: boolean }): Promise<Store> {
        const response = await this.httpClient.request<{ success: boolean; data: Store }>({
            method: 'PUT',
            url: `/stores/${id}`,
            body: data,
        });

        return response.data.data;
    }
}
