/**
 * createStockUseCases
 *
 * Composition Root do módulo de Stock (camada Infrastructure).
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Dependency Injection Manual
 * ═══════════════════════════════════════════════════════════════
 *
 * Este arquivo é o ÚNICO local onde instanciações (new) ocorrem
 * para o módulo de Stock. Isso garante:
 *
 * - Inversão de dependências (DIP)
 * - Facilidade de testes (substituição de doubles)
 * - Rastreabilidade de dependências
 * - Isolamento de detalhes de infraestrutura
 *
 * ═══════════════════════════════════════════════════════════════
 * FLUXO DE WIRING
 * ═══════════════════════════════════════════════════════════════
 *
 * HttpClient (entrada)
 *     │
 *     ▼
 * StockHttpAdapter (implements StockReadPort, StockWritePort)
 *     │
 *     ├──────────────────────────────────────┐
 *     ▼                                      ▼
 * StockReadPort                        StockWritePort
 *     │                                      │
 *     └──────────┬───────────────────────────┘
 *                ▼
 *     StockApplicationService
 *                │
 *     ┌──────────┼──────────┬──────────┬──────────┐
 *     ▼          ▼          ▼          ▼          ▼
 * GetStock   GetUrgent  GetByStatus GetDash  Withdraw
 * Overview    Stock                  Summary  StockItem
 */

import type { HttpClient } from '../http/HttpClient';
import { StockHttpAdapter } from '../adapters/StockHttpAdapter';

// Application Layer imports
import { StockApplicationService } from '../../application/services/StockApplicationService';
import { GetStockOverview } from '../../application/use-cases/GetStockOverview';
import { GetUrgentStock } from '../../application/use-cases/GetUrgentStock';
import { GetStockByStatus } from '../../application/use-cases/GetStockByStatus';
import { GetStockDashboardSummary } from '../../application/use-cases/GetStockDashboardSummary';
import { WithdrawStockItem } from '../../application/use-cases/WithdrawStockItem';

/**
 * Bundle de UseCases expostos para a UI.
 * A Presentation Layer deve consumir APENAS esta interface.
 */
export interface StockUseCasesBundle {
    /** Retorna todos os itens de estoque */
    readonly getStockOverview: GetStockOverview;

    /** Retorna itens urgentes (danger/expired) */
    readonly getUrgentStock: GetUrgentStock;

    /** Retorna itens filtrados por status */
    readonly getStockByStatus: GetStockByStatus;

    /** Retorna dados agregados para dashboard */
    readonly getStockDashboardSummary: GetStockDashboardSummary;

    /** Retira quantidade de um item */
    readonly withdrawStockItem: WithdrawStockItem;
}

/**
 * Composição completa do módulo Stock.
 * Inclui UseCases + acesso aos Ports (para debug/diagnóstico).
 */
export interface StockComposition extends StockUseCasesBundle {
    /** Adapter concreto (uso interno/debug) */
    readonly stockAdapter: StockHttpAdapter;
}

/**
 * Cria o Composition Root do módulo de Stock.
 *
 * @param httpClient - Cliente HTTP já instanciado (injetado externamente)
 * @returns Composição completa com UseCases prontos para uso
 *
 * @example
 * ```typescript
 * const httpClient = new FetchHttpClient('http://localhost:3000');
 * const { getStockOverview, withdrawStockItem } = createStockUseCases(httpClient);
 *
 * const result = await getStockOverview.execute();
 * if (result.isSuccess) {
 *   console.log(result.value); // StockItemVM[]
 * }
 * ```
 */
export function createStockUseCases(httpClient: HttpClient): StockComposition {
    // ═══════════════════════════════════════════════════════════
    // STEP 1: Instanciar Adapter (implementa Ports)
    // ═══════════════════════════════════════════════════════════
    const stockAdapter = new StockHttpAdapter(httpClient);

    // ═══════════════════════════════════════════════════════════
    // STEP 2: Instanciar Application Service
    // ═══════════════════════════════════════════════════════════
    const stockApplicationService = new StockApplicationService();

    // ═══════════════════════════════════════════════════════════
    // STEP 3: Instanciar UseCases com dependências injetadas
    // ═══════════════════════════════════════════════════════════
    const getStockOverview = new GetStockOverview(
        stockApplicationService,
        stockAdapter // como StockReadPort
    );

    const getUrgentStock = new GetUrgentStock(
        stockApplicationService,
        stockAdapter // como StockReadPort
    );

    const getStockByStatus = new GetStockByStatus(
        stockApplicationService,
        stockAdapter // como StockReadPort
    );

    const getStockDashboardSummary = new GetStockDashboardSummary(
        stockApplicationService,
        stockAdapter // como StockReadPort
    );

    const withdrawStockItem = new WithdrawStockItem(
        stockApplicationService,
        stockAdapter // como StockWritePort
    );

    // ═══════════════════════════════════════════════════════════
    // STEP 4: Retornar bundle completo
    // ═══════════════════════════════════════════════════════════
    return {
        // UseCases (interface pública para UI)
        getStockOverview,
        getUrgentStock,
        getStockByStatus,
        getStockDashboardSummary,
        withdrawStockItem,

        // Adapter (acesso interno/debug)
        stockAdapter,
    };
}
