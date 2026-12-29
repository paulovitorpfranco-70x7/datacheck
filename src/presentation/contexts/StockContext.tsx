/**
 * Stock Context
 *
 * React Context para expor UseCases de Stock à Presentation Layer.
 * Este Context segue o padrão estabelecido por AuthContext.tsx.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Presentation Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Expor StockUseCasesBundle via Context
 * - Prover hook tipado com guard de undefined
 *
 * NÃO contém:
 * - Lógica de negócio
 * - Instanciações (new)
 * - Imports de Infrastructure (além de type)
 */

import { createContext, useContext, ReactNode } from 'react';
import type { StockUseCasesBundle } from '@/infrastructure';

/**
 * Context que expõe o bundle de UseCases de Stock.
 * Inicializado como undefined para forçar uso dentro do Provider.
 */
const StockContext = createContext<StockUseCasesBundle | undefined>(undefined);

/**
 * Props do StockProvider.
 */
interface StockProviderProps {
    /** Bundle de UseCases já instanciados (injetado pelo Composition Root) */
    useCases: StockUseCasesBundle;
    /** Componentes filhos */
    children: ReactNode;
}

/**
 * Provider que injeta o bundle de UseCases no Context.
 *
 * @param useCases - Bundle de UseCases (vem do Composition Root)
 * @param children - Componentes filhos que terão acesso ao Context
 */
export function StockProvider({ useCases, children }: StockProviderProps) {
    return (
        <StockContext.Provider value={useCases}>
            {children}
        </StockContext.Provider>
    );
}

/**
 * Hook para consumir o bundle de UseCases de Stock.
 *
 * @throws Error se usado fora do StockProvider
 * @returns StockUseCasesBundle com todos os UseCases disponíveis
 *
 * @example
 * ```tsx
 * const { getStockOverview, withdrawStockItem } = useStock();
 *
 * const result = await getStockOverview.execute();
 * if (result.isSuccess) {
 *   setItems(result.value);
 * }
 * ```
 */
export function useStock(): StockUseCasesBundle {
    const context = useContext(StockContext);
    if (context === undefined) {
        throw new Error('useStock must be used within a StockProvider');
    }
    return context;
}
