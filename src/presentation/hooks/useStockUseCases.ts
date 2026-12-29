/**
 * useStockUseCases Hook
 *
 * Presentation Layer hook for stock operations.
 * Consumes Use Cases from Application Layer.
 *
 * ALLOWED IMPORTS:
 * - application/use-cases/*
 * - application/view-models/*
 * - application/result
 * - application/errors
 *
 * FORBIDDEN IMPORTS:
 * - domain/*
 * - application/services/*
 * - application/ports/*
 * - infrastructure/*
 *
 * NOTE: This hook requires Use Cases to be injected.
 * Infrastructure layer (Chat 05) will provide the composition root
 * that instantiates Use Cases with proper dependencies.
 */

import { useState, useCallback } from 'react';
import type { StockItemVM, StockDashboardVM } from '@/application';
import type {
    GetStockOverview,
    GetUrgentStock,
    GetStockByStatus,
    GetStockDashboardSummary,
} from '@/application';

/**
 * Result state for async operations.
 */
interface AsyncState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

/**
 * Use Cases bundle - to be provided by composition root.
 */
export interface StockUseCases {
    getStockOverview: GetStockOverview;
    getUrgentStock: GetUrgentStock;
    getStockByStatus: GetStockByStatus;
    getStockDashboardSummary: GetStockDashboardSummary;
}

/**
 * Hook return type.
 */
interface UseStockUseCasesReturn {
    // Stock items state
    items: AsyncState<StockItemVM[]>;

    // Dashboard state
    dashboard: AsyncState<StockDashboardVM>;

    // Actions
    fetchOverview: () => Promise<void>;
    fetchUrgent: () => Promise<void>;
    fetchByStatus: (status: string) => Promise<void>;
    fetchDashboard: () => Promise<void>;
}

/**
 * Hook for stock operations using Use Cases.
 *
 * @param useCases - Use Cases bundle (provided by composition root in Chat 05)
 *
 * Usage pattern in components:
 *
 * const { items, fetchOverview } = useStockUseCases(useCases);
 *
 * useEffect(() => {
 *   fetchOverview();
 * }, []);
 *
 * if (items.loading) return <Spinner />;
 * if (items.error) return <Error message={items.error} />;
 * return <StockList items={items.data} />;
 */
export function useStockUseCases(useCases: StockUseCases): UseStockUseCasesReturn {
    const [items, setItems] = useState<AsyncState<StockItemVM[]>>({
        data: null,
        loading: false,
        error: null,
    });

    const [dashboard, setDashboard] = useState<AsyncState<StockDashboardVM>>({
        data: null,
        loading: false,
        error: null,
    });

    /**
     * Fetch all stock items overview.
     * Calls GetStockOverview use case and handles Result.
     */
    const fetchOverview = useCallback(async () => {
        setItems((prev) => ({ ...prev, loading: true, error: null }));

        const result = await useCases.getStockOverview.execute();

        if (!result.isSuccess) {
            setItems({ data: null, loading: false, error: result.error.message });
            return;
        }
        setItems({ data: result.value, loading: false, error: null });
    }, [useCases]);

    /**
     * Fetch urgent stock items.
     * Calls GetUrgentStock use case and handles Result.
     */
    const fetchUrgent = useCallback(async () => {
        setItems((prev) => ({ ...prev, loading: true, error: null }));

        const result = await useCases.getUrgentStock.execute();

        if (!result.isSuccess) {
            setItems({ data: null, loading: false, error: result.error.message });
            return;
        }
        setItems({ data: result.value, loading: false, error: null });
    }, [useCases]);

    /**
     * Fetch stock items by status.
     * Calls GetStockByStatus use case and handles Result.
     */
    const fetchByStatus = useCallback(async (status: string) => {
        setItems((prev) => ({ ...prev, loading: true, error: null }));

        const result = await useCases.getStockByStatus.execute(status);

        if (!result.isSuccess) {
            setItems({ data: null, loading: false, error: result.error.message });
            return;
        }
        setItems({ data: result.value, loading: false, error: null });
    }, [useCases]);

    /**
     * Fetch dashboard summary.
     * Calls GetStockDashboardSummary use case and handles Result.
     */
    const fetchDashboard = useCallback(async () => {
        setDashboard((prev) => ({ ...prev, loading: true, error: null }));

        const result = await useCases.getStockDashboardSummary.execute();

        if (!result.isSuccess) {
            setDashboard({ data: null, loading: false, error: result.error.message });
            return;
        }
        setDashboard({ data: result.value, loading: false, error: null });
    }, [useCases]);

    return {
        items,
        dashboard,
        fetchOverview,
        fetchUrgent,
        fetchByStatus,
        fetchDashboard,
    };
}
