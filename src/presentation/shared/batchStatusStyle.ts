import type { BatchStatus } from '@/domain/rules/batchStatus';

export const statusLabels: Record<BatchStatus, string> = {
    safe: 'Dentro do prazo',
    warning: 'Atenção',
    danger: 'Até 30 dias',
    expired: 'Vencido',
};

export const statusColors: Record<BatchStatus, string> = {
    safe: 'badge-safe',
    warning: 'badge-warning',
    danger: 'badge-danger',
    expired: 'badge-expired',
};

export const rowColors: Record<BatchStatus, string> = {
    safe: 'row-safe',
    warning: 'row-warning',
    danger: 'row-danger',
    expired: 'row-expired',
};
