/**
 * Faixas de validade de um lote.
 *
 * Mesma regra da API (backend/src/modules/products/entities/batch.entity.ts).
 * A tela usa esta cópia só para mostrar a prévia antes de salvar.
 */
export type BatchStatus = 'safe' | 'warning' | 'danger' | 'expired';

export function calculateStatus(daysRemaining: number): BatchStatus {
    if (daysRemaining < 0) return 'expired';
    if (daysRemaining <= 30) return 'danger';
    if (daysRemaining <= 90) return 'warning';
    return 'safe';
}
