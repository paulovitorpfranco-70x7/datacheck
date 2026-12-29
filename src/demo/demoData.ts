import { addDays } from 'date-fns';
import { toDateOnly } from '@/lib/dateOnly';
import type { UserRole } from '@/application/auth/types/AuthUser';

/**
 * Empresa inventada para a demonstração. Nenhum dado aqui é real.
 * As datas são relativas a hoje, para sempre haver lotes em todas as faixas.
 */

export interface DemoUser {
    id: string;
    name: string;
    cpf: string | null;
    matricula: string;
    role: UserRole;
    roleLabel: string;
    storeId: string | null;
    active: boolean;
    createdAt: string;
}

export interface DemoProduct {
    id: string;
    ean: string;
    description: string;
    averageCost: number;
    stockCurve: 'A' | 'B' | 'C';
    unitsPerPackage: number | null;
}

export interface DemoBatch {
    id: string;
    productId: string;
    storeId: string;
    createdByUserId: string;
    quantity: number;
    expirationDate: string;
    batchNumber: string | null;
    isExternal: boolean;
    originStoreName: string | null;
    arrivalDate: string | null;
}

export interface DemoWithdrawal {
    id: string;
    batchId: string;
    storeId: string;
    withdrawnQuantity: number;
    withdrawnDate: string;
    withdrawnBy: string;
    reason: string;
    status: 'withdrawn' | 'returned' | 'discarded';
    returnedQuantity?: number;
    returnedDate?: string;
    returnedBy?: string;
    returnReason?: string;
}

export interface DemoNotification {
    id: string;
    userId: string;
    title: string;
    message: string;
    type: 'expired' | 'warning' | 'info';
    isRead: boolean;
    createdAt: string;
}

export const roleLabels: Record<UserRole, string> = {
    employee: 'Colaborador',
    store_manager: 'Gerente de Loja',
    supervisor: 'Supervisor',
    system_admin: 'Administrador',
};

const CENTRO = 'loja-centro';
const PRAIA = 'loja-praia';

const inDays = (days: number) => toDateOnly(addDays(new Date(), days));

const PRODUCTS: Array<[string, 'A' | 'B' | 'C', number]> = [
    ['Dipirona 500mg 10 comprimidos', 'A', 4.2],
    ['Paracetamol 750mg 20 comprimidos', 'A', 7.9],
    ['Losartana 50mg 30 comprimidos', 'A', 9.5],
    ['Amoxicilina 500mg 21 cápsulas', 'B', 18.3],
    ['Loratadina 10mg 12 comprimidos', 'B', 6.8],
    ['Omeprazol 20mg 28 cápsulas', 'B', 11.4],
    ['Vitamina C 1g 10 comprimidos', 'C', 8.7],
    ['Soro fisiológico 500ml', 'C', 5.1],
    ['Ibuprofeno 400mg 10 cápsulas', 'A', 8.2],
    ['Protetor solar FPS 50 200ml', 'C', 34.9],
];

/** produto, loja, quem cadastrou, quantidade, dias até vencer, loja de origem */
const BATCHES: Array<[number, string, string, number, number, string?]> = [
    [0, CENTRO, 'bia', 12, -9],
    [3, CENTRO, 'bia', 4, -2],
    [9, CENTRO, 'rui', 3, 6],
    [1, CENTRO, 'bia', 45, 20],
    [6, CENTRO, 'bia', 5, 20],
    [4, CENTRO, 'rui', 18, 27],
    [2, CENTRO, 'bia', 30, 55],
    [8, CENTRO, 'bia', 24, 62],
    [5, CENTRO, 'rui', 22, 80],
    [7, CENTRO, 'bia', 40, 210],
    [1, CENTRO, 'bia', 80, 295],
    [2, CENTRO, 'bia', 60, 340],
    [0, CENTRO, 'rui', 95, 410],
    [5, CENTRO, 'rui', 10, 25, 'Loja Praia (exemplo)'],
    [8, CENTRO, 'bia', 16, 75, 'Loja Praia (exemplo)'],
    [0, PRAIA, 'leo', 9, -5],
    [5, PRAIA, 'leo', 33, 14],
    [4, PRAIA, 'leo', 10, 70],
    [1, PRAIA, 'leo', 50, 260],
    // Lotes já zerados: aparecem só no histórico de vencimentos por mês
    ...[[-40, 3], [-45, 5], [-75, 6], [-80, 1], [-105, 7], [-110, 0], [-112, 4], [-140, 2], [-145, 9]]
        .map(([days, product]): [number, string, string, number, number] => [product, CENTRO, 'bia', 0, days]),
];

export function createDemoData() {
    const createdAt = new Date().toISOString();

    const user = (id: string, matricula: string, name: string, role: UserRole, storeId: string | null): DemoUser => ({
        id, matricula, name, role, storeId, roleLabel: roleLabels[role], cpf: null, active: true, createdAt,
    });

    const products: DemoProduct[] = PRODUCTS.map(([description, stockCurve, averageCost], index) => ({
        id: `produto-${index}`,
        ean: `20000000${String(index + 1).padStart(4, '0')}0`,
        description,
        averageCost,
        stockCurve,
        unitsPerPackage: null,
    }));

    const batches: DemoBatch[] = BATCHES.map(([product, storeId, author, quantity, days, origin], index) => ({
        id: `lote-${index}`,
        productId: `produto-${product}`,
        storeId,
        createdByUserId: author,
        quantity,
        expirationDate: inDays(days),
        batchNumber: `DEMO-${String(index + 1).padStart(3, '0')}`,
        isExternal: !!origin,
        originStoreName: origin ?? null,
        arrivalDate: origin ? inDays(-3) : null,
    }));

    const withdrawals: DemoWithdrawal[] = [
        { id: 'retirada-1', batchId: 'lote-0', storeId: CENTRO, withdrawnQuantity: 6, withdrawnDate: inDays(-8), withdrawnBy: 'Bia Vendedora', reason: 'expired', status: 'discarded' },
        { id: 'retirada-2', batchId: 'lote-1', storeId: CENTRO, withdrawnQuantity: 3, withdrawnDate: inDays(-1), withdrawnBy: 'Bia Vendedora', reason: 'expired', status: 'withdrawn' },
        {
            id: 'retirada-3', batchId: 'lote-5', storeId: CENTRO, withdrawnQuantity: 5, withdrawnDate: inDays(-4), withdrawnBy: 'Bia Vendedora', reason: 'expiring',
            status: 'returned', returnedQuantity: 5, returnedDate: inDays(-3), returnedBy: 'Rui Gerente', returnReason: 'Promoção no balcão',
        },
        { id: 'retirada-4', batchId: 'lote-2', storeId: CENTRO, withdrawnQuantity: 2, withdrawnDate: inDays(-2), withdrawnBy: 'Rui Gerente', reason: 'damaged', status: 'withdrawn' },
    ];

    const notifications: DemoNotification[] = ['marina', 'rui', 'bia'].map((userId) => ({
        id: `aviso-${userId}`,
        userId,
        title: '2 lotes vencidos na loja',
        message: 'Dipirona 500mg e Amoxicilina 500mg precisam sair da área de vendas.',
        type: 'expired',
        isRead: false,
        createdAt,
    }));

    return {
        stores: [
            { id: CENTRO, name: 'Loja Centro (exemplo)', active: true },
            { id: PRAIA, name: 'Loja Praia (exemplo)', active: true },
        ],
        users: [
            user('marina', '1000', 'Marina Supervisora', 'supervisor', null),
            user('rui', '2001', 'Rui Gerente', 'store_manager', CENTRO),
            user('bia', '3001', 'Bia Vendedora', 'employee', CENTRO),
            user('leo', '3002', 'Leo Vendedor', 'employee', PRAIA),
        ],
        products,
        batches,
        withdrawals,
        notifications,
    };
}

export type DemoData = ReturnType<typeof createDemoData>;
