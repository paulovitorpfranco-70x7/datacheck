/**
 * StockHttpAdapter
 *
 * Implementação HTTP dos Ports de leitura e escrita de estoque
 * definidos na Application Layer.
 *
 * Responsabilidades:
 * - Traduzir chamadas dos casos de uso em requisições HTTP
 * - Mapear respostas HTTP para os contratos esperados
 *
 * NÃO contém:
 * - lógica de negócio
 * - regras de domínio
 */

import type { HttpClient } from '../http/HttpClient';
import type { StockReadPort } from '../../application/ports/StockReadPort';
import type { StockWritePort } from '../../application/ports/StockWritePort';
import type { StockItem } from '../../domain/entities/StockItem';

export class StockHttpAdapter implements StockReadPort, StockWritePort {
    constructor(private readonly httpClient: HttpClient) { }

    async findAll(): Promise<StockItem[]> {
        const response = await this.httpClient.request<StockItem[]>({
            method: 'GET',
            url: '/stocks',
        });

        return response.data;
    }

    async findUrgent(): Promise<StockItem[]> {
        const response = await this.httpClient.request<StockItem[]>({
            method: 'GET',
            url: '/stocks/urgent',
        });

        return response.data;
    }

    async findByStatus(status: string): Promise<StockItem[]> {
        const response = await this.httpClient.request<StockItem[]>({
            method: 'GET',
            url: `/stocks/status/${status}`,
        });

        return response.data;
    }

    async findById(id: string): Promise<StockItem | null> {
        const response = await this.httpClient.request<StockItem | null>({
            method: 'GET',
            url: `/stocks/${id}`,
        });

        return response.data;
    }

    async withdraw(
        stockItemId: string,
        quantity: number,
        reason: string,
        withdrawnBy: string
    ): Promise<void> {
        await this.httpClient.request<void>({
            method: 'POST',
            url: `/stocks/${stockItemId}/withdraw`,
            body: {
                quantity,
                reason,
                withdrawnBy,
            },
        });
    }

    async save(item: StockItem): Promise<void> {
        await this.httpClient.request<void>({
            method: 'POST',
            url: '/stocks',
            body: item,
        });
    }
}
