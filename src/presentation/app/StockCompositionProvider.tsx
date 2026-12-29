/**
 * StockCompositionProvider
 *
 * Bridge de composição que conecta Infrastructure à Presentation.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Composition Bridge
 * ═══════════════════════════════════════════════════════════════
 *
 * Este é o ÚNICO componente da Presentation Layer que importa
 * diretamente de Infrastructure. Ele isola a criação de
 * dependências e expõe apenas o bundle de UseCases.
 *
 * Responsabilidades:
 * - Chamar createStockUseCases UMA única vez (via useMemo)
 * - Extrair apenas StockUseCasesBundle
 * - Injetar o bundle no StockProvider
 *
 * NÃO contém:
 * - Lógica de negócio
 * - Exposição de StockComposition
 * - Exposição de stockAdapter
 * - Renderização de UI
 */

import { useMemo, ReactNode } from 'react';
import { createStockUseCases } from '@/infrastructure';
import type { HttpClient, StockUseCasesBundle } from '@/infrastructure';
import { StockProvider } from '../contexts/StockContext';

/**
 * Props do StockCompositionProvider.
 */
interface StockCompositionProviderProps {
    /** Cliente HTTP já instanciado (injetado externamente) */
    httpClient: HttpClient;
    /** Componentes filhos que terão acesso aos UseCases */
    children: ReactNode;
}

/**
 * Bridge de composição do módulo Stock.
 *
 * Conecta o Composition Root (Infrastructure) ao Context (Presentation),
 * garantindo que createStockUseCases seja chamado exatamente uma vez
 * por instância do componente.
 *
 * @param httpClient - Cliente HTTP para comunicação com o backend
 * @param children - Componentes filhos
 *
 * @example
 * ```tsx
 * <StockCompositionProvider httpClient={myHttpClient}>
 *   <App />
 * </StockCompositionProvider>
 * ```
 */
export function StockCompositionProvider({
    httpClient,
    children,
}: StockCompositionProviderProps) {
    // ═══════════════════════════════════════════════════════════
    // Composição única via useMemo
    // ═══════════════════════════════════════════════════════════
    const useCases: StockUseCasesBundle = useMemo(() => {
        const composition = createStockUseCases(httpClient);

        // Extrai APENAS o bundle público (sem stockAdapter)
        return {
            getStockOverview: composition.getStockOverview,
            getUrgentStock: composition.getUrgentStock,
            getStockByStatus: composition.getStockByStatus,
            getStockDashboardSummary: composition.getStockDashboardSummary,
            withdrawStockItem: composition.withdrawStockItem,
        };
    }, [httpClient]);

    // ═══════════════════════════════════════════════════════════
    // Injeta o bundle no StockProvider
    // ═══════════════════════════════════════════════════════════
    return (
        <StockProvider useCases={useCases}>
            {children}
        </StockProvider>
    );
}
