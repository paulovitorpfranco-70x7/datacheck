import { differenceInCalendarDays, format, startOfMonth, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { calculateStatus } from '@/domain/rules/batchStatus';
import type { UserRole } from '@/application/auth/types/AuthUser';
import type { HttpClient, HttpRequest, HttpResponse } from '@/infrastructure/http/HttpClient';
import { HttpError } from '@/infrastructure/http/HttpError';
import { parseDateOnly, toDateOnly } from '@/lib/dateOnly';
import { createDemoData, roleLabels, type DemoBatch, type DemoData, type DemoUser, type DemoWithdrawal } from './demoData';

const TOKEN_PREFIX = 'demo:';

// Corpo de requisição já preenchido pelas telas; a validação de verdade é a da API
type Body = Record<string, never>;
type Handler = (context: { user: DemoUser; params: string[]; query: URLSearchParams; body: Body }) => unknown;

const fail = (status: number, message: string): never => {
    throw new HttpError(status, message, { message });
};

/**
 * API de mentira do modo demonstração (npm run demo).
 *
 * Responde às mesmas rotas usadas pelas telas, com dados inventados na memória
 * do navegador. Recarregar a página volta ao início. Serve para ver a interface
 * sem instalar banco nem servidor; as regras que valem são as de backend/.
 */
export class DemoHttpClient implements HttpClient {
    private readonly data: DemoData = createDemoData();
    private nextId = 1;

    async request<TResponse = unknown, TBody = unknown>(request: HttpRequest<TBody>): Promise<HttpResponse<TResponse>> {
        const [path, search] = request.url.split('?');
        const body = (request.body ?? {}) as unknown as Body;

        if (path === '/auth/login') {
            return this.respond(this.login(body)) as HttpResponse<TResponse>;
        }

        const token = request.headers?.Authorization?.replace('Bearer ', '') ?? '';
        const user = this.data.users.find(({ id, active }) => active && token === TOKEN_PREFIX + id)
            ?? fail(401, 'Entre novamente para continuar');

        for (const [method, pattern, handler] of this.routes) {
            const match = method === request.method && pattern.exec(path);
            if (match) {
                const data = handler({ user, params: match.slice(1), query: new URLSearchParams(search), body });
                return this.respond(data) as HttpResponse<TResponse>;
            }
        }
        return fail(404, `Rota fora da demonstração: ${request.method} ${path}`);
    }

    private readonly routes: Array<[string, RegExp, Handler]> = [
        ['GET', /^\/notifications$/, ({ user }) => this.data.notifications.filter((item) => item.userId === user.id && !item.isRead)],
        ['PATCH', /^\/notifications\/([^/]+)\/read$/, ({ params: [id] }) => {
            this.data.notifications.filter((item) => item.id === id).forEach((item) => { item.isRead = true; });
        }],
        ['POST', /^\/notifications\/mark-all-read$/, ({ user }) => {
            this.data.notifications.filter((item) => item.userId === user.id).forEach((item) => { item.isRead = true; });
        }],

        ['POST', /^\/products\/import-batch$/, ({ user, body }) => this.importProducts(user, body as unknown as Record<string, unknown>[])],
        ['GET', /^\/products\/(\d+)$/, ({ params: [ean] }) => {
            const product = this.data.products.find((item) => item.ean === ean);
            return product ? { found: true, product } : { found: false };
        }],
        ['POST', /^\/products$/, ({ body }) => {
            if (this.data.products.some(({ ean }) => ean === body.ean)) fail(409, 'Já existe um produto com este EAN');
            const product = { unitsPerPackage: null, ...(body as object), id: this.id('produto') } as DemoData['products'][number];
            this.data.products.push(product);
            return { success: true, product };
        }],

        ['GET', /^\/batches\/stats$/, ({ user }) => {
            const byStatus = { safe: 0, warning: 0, danger: 0, expired: 0 };
            const batches = this.visibleBatches(user).map((batch) => this.describe(batch));
            batches.forEach(({ status }) => { byStatus[status]++; });
            const valueAtRisk = batches
                .filter(({ status }) => status !== 'safe')
                .reduce((sum, { quantity, product }) => sum + quantity * product.averageCost, 0);
            return { total: batches.length, valueAtRisk, byStatus };
        }],
        ['GET', /^\/batches\/stats-by-curve$/, ({ user }) => {
            const byCurve = { A: 0, B: 0, C: 0 };
            const batches = this.visibleBatches(user);
            batches.forEach((batch) => { byCurve[this.product(batch).stockCurve]++; });
            return { total: batches.length, byCurve };
        }],
        ['GET', /^\/batches\/urgent$/, ({ user }) => {
            const batches = this.visibleBatches(user)
                .map((batch) => this.describe(batch))
                .filter(({ status }) => status === 'danger' || status === 'expired')
                .slice(0, 10);
            return { total: batches.length, batches };
        }],
        ['GET', /^\/batches\/staff-ranking$/, ({ user }) => {
            const batches = this.data.batches.filter(({ storeId }) => !user.storeId || storeId === user.storeId);
            const data = this.data.users
                .map(({ id, name }) => ({ userId: id, name, batchesCreated: batches.filter((batch) => batch.createdByUserId === id).length }))
                .filter(({ batchesCreated }) => batchesCreated > 0)
                .sort((a, b) => b.batchesCreated - a.batchesCreated)
                .map((item, index) => ({ rank: index + 1, ...item }));
            return { success: true, data };
        }],
        ['GET', /^\/batches\/trend$/, ({ user }) => ({ success: true, data: this.trend(user) })],
        ['GET', /^\/batches$/, ({ user, query }) => this.page(query, this.visibleBatches(user)
            .filter(({ isExternal }) => !query.has('isExternal') || String(isExternal) === query.get('isExternal'))
            .map((batch) => this.describe(batch)))],
        ['POST', /^\/batches$/, ({ user, body }) => {
            const storeId = user.storeId
                ?? fail(403, 'Seu usuário não está vinculado a uma loja. Este cadastro é feito por alguém da loja.');
            const product = this.data.products.find(({ ean }) => ean === body.ean) ?? fail(404, 'Produto não encontrado');
            const batch: DemoBatch = {
                batchNumber: null, isExternal: false, originStoreName: null, arrivalDate: null,
                ...(body as object as Pick<DemoBatch, 'quantity' | 'expirationDate'>),
                id: this.id('lote'), productId: product.id, storeId, createdByUserId: user.id,
            };
            this.data.batches.push(batch);
            return { success: true, data: this.describe(batch) };
        }],
        ['PATCH', /^\/batches\/([^/]+)$/, ({ user, params: [id], body }) => {
            const batch = Object.assign(this.findBatch(user, id), { quantity: body.quantity, expirationDate: body.expirationDate });
            return { success: true, data: this.describe(batch) };
        }],
        ['DELETE', /^\/batches\/([^/]+)$/, ({ user, params: [id] }) => {
            const batch = this.findBatch(user, id);
            if (this.data.withdrawals.some(({ batchId }) => batchId === id)) {
                fail(409, 'Este lote já tem retiradas registradas e não pode ser excluído');
            }
            this.data.batches.splice(this.data.batches.indexOf(batch), 1);
            return { success: true };
        }],

        ['GET', /^\/withdrawals$/, ({ user, query }) => this.page(query, this.visibleWithdrawals(user, query)
            .filter(({ status }) => !query.has('status') || status === query.get('status')))],
        ['GET', /^\/withdrawals\/stats$/, ({ user, query }) => {
            const items = this.visibleWithdrawals(user, query);
            const count = (status: DemoWithdrawal['status']) => items.filter((item) => item.status === status).length;
            return {
                success: true,
                data: {
                    total: items.length,
                    byStatus: { withdrawn: count('withdrawn'), returned: count('returned'), discarded: count('discarded') },
                    totalQuantityWithdrawn: items.reduce((sum, item) => sum + item.withdrawnQuantity, 0),
                    totalQuantityReturned: items.reduce((sum, item) => sum + (item.returnedQuantity ?? 0), 0),
                    estimatedLoss: items
                        .filter(({ status }) => status === 'discarded')
                        .reduce((sum, item) => sum + item.batch.product.averageCost * item.withdrawnQuantity, 0),
                },
            };
        }],
        ['POST', /^\/withdrawals$/, ({ user, body }) => {
            const batch = this.findBatch(user, body.batchId);
            if (body.withdrawnQuantity > batch.quantity) fail(400, `Quantidade insuficiente. Disponível: ${batch.quantity}`);
            batch.quantity -= body.withdrawnQuantity;
            this.data.withdrawals.unshift({
                ...(body as object as Pick<DemoWithdrawal, 'batchId' | 'withdrawnQuantity' | 'withdrawnDate' | 'reason'>),
                id: this.id('retirada'), storeId: batch.storeId, withdrawnBy: user.name, status: 'withdrawn',
            });
            return { success: true };
        }],
        ['PATCH', /^\/withdrawals\/([^/]+)\/return$/, ({ user, params: [id], body }) => {
            const withdrawal = this.findOpenWithdrawal(user, id);
            if (body.returnedQuantity > withdrawal.withdrawnQuantity) fail(400, `Quantidade inválida. Retirado: ${withdrawal.withdrawnQuantity}`);
            this.batch(withdrawal).quantity += body.returnedQuantity;
            Object.assign(withdrawal, body, { status: 'returned', returnedBy: user.name });
            return { success: true };
        }],
        ['PATCH', /^\/withdrawals\/([^/]+)\/discard$/, ({ user, params: [id] }) => {
            this.findOpenWithdrawal(user, id).status = 'discarded';
            return { success: true };
        }],

        ['GET', /^\/stores$/, () => ({ success: true, data: [...this.data.stores] })],
        ['POST', /^\/stores$/, ({ user, body }) => {
            if (user.role !== 'supervisor') fail(403, 'Só o supervisor cadastra lojas');
            const store = { id: this.id('loja'), name: body.name as string, active: true };
            this.data.stores.push(store);
            return { success: true, data: store };
        }],
        ['PUT', /^\/stores\/([^/]+)$/, ({ user, params: [id], body }) => {
            if (user.role !== 'supervisor') fail(403, 'Só o supervisor altera lojas');
            const store = this.data.stores.find((item) => item.id === id) ?? fail(404, 'Loja não encontrada');
            return { success: true, data: Object.assign(store, body) };
        }],

        ['GET', /^\/users$/, ({ user }) => ({
            success: true,
            data: this.data.users.filter(({ storeId }) => !user.storeId || storeId === user.storeId),
        })],
        ['POST', /^\/users$/, ({ user, body }) => {
            const { password: _password, ...input } = body as object as { password: string } & DemoUser;
            this.assertCanManage(user, input.role);
            const created: DemoUser = {
                ...input,
                id: this.id('usuario'), cpf: input.cpf ?? null, storeId: input.storeId || null, roleLabel: roleLabels[input.role],
                active: true, createdAt: new Date().toISOString(),
            };
            this.data.users.push(created);
            return { success: true, data: created };
        }],
        ['PATCH', /^\/users\/([^/]+)$/, ({ user, params: [id], body }) => {
            const target = this.data.users.find((item) => item.id === id) ?? fail(404, 'Usuário não encontrado');
            const { newPassword: _newPassword, ...changes } = body as object as { newPassword?: string } & Partial<DemoUser>;
            this.assertCanManage(user, target.role);
            if (changes.role) this.assertCanManage(user, changes.role);
            Object.assign(target, changes);
            target.roleLabel = roleLabels[target.role];
            return { success: true, data: target };
        }],
        ['DELETE', /^\/users\/([^/]+)$/, ({ user, params: [id] }) => {
            if (user.role !== 'supervisor' || id === user.id) fail(403, 'Só o supervisor exclui usuários, e não a si mesmo');
            this.data.users = this.data.users.filter((item) => item.id !== id);
            return { success: true };
        }],
    ];

    private login(body: Body) {
        const user = this.data.users.find(({ matricula, active }) => active && matricula === body.identifier)
            ?? fail(401, 'Na demonstração, escolha um dos perfis abaixo');
        return { success: true, data: { token: TOKEN_PREFIX + user.id, user } };
    }

    /** Vendedor vê os lotes que cadastrou; gerente, os da loja; supervisor, os da empresa. */
    private visibleBatches(user: DemoUser): DemoBatch[] {
        return this.data.batches
            .filter((batch) => batch.quantity > 0 && this.canSee(user, batch))
            .sort((a, b) => a.expirationDate.localeCompare(b.expirationDate));
    }

    private canSee(user: DemoUser, batch: DemoBatch): boolean {
        return (!user.storeId || batch.storeId === user.storeId)
            && (user.role !== 'employee' || batch.createdByUserId === user.id);
    }

    private findBatch(user: DemoUser, id: string): DemoBatch {
        return this.data.batches.find((batch) => batch.id === id && this.canSee(user, batch)) ?? fail(404, 'Lote não encontrado');
    }

    private visibleWithdrawals(user: DemoUser, query: URLSearchParams) {
        const from = query.get('startDate') ?? '';
        const to = query.get('endDate') ?? '9999-12-31';
        return this.data.withdrawals
            .filter(({ storeId, withdrawnDate }) => (!user.storeId || storeId === user.storeId) && withdrawnDate >= from && withdrawnDate <= to)
            .map((withdrawal) => ({ ...withdrawal, batch: this.describe(this.batch(withdrawal)) }));
    }

    private findOpenWithdrawal(user: DemoUser, id: string): DemoWithdrawal {
        const withdrawal = this.data.withdrawals.find((item) => item.id === id && (!user.storeId || item.storeId === user.storeId))
            ?? fail(404, 'Retirada não encontrada');
        return withdrawal.status === 'withdrawn' ? withdrawal : fail(400, 'Produto não está retirado');
    }

    private batch({ batchId }: DemoWithdrawal): DemoBatch {
        return this.data.batches.find(({ id }) => id === batchId)!;
    }

    private product({ productId }: DemoBatch) {
        return this.data.products.find(({ id }) => id === productId)!;
    }

    private describe(batch: DemoBatch) {
        const daysRemaining = differenceInCalendarDays(parseDateOnly(batch.expirationDate), new Date());
        const returns = this.data.withdrawals.flatMap(({ batchId, returnedDate }) => (batchId === batch.id && returnedDate ? [returnedDate] : []));
        return {
            ...batch,
            product: this.product(batch),
            daysRemaining,
            status: calculateStatus(daysRemaining),
            lastReturnDate: returns.sort().at(-1) ?? null,
        };
    }

    /** Lotes que venceram em cada um dos últimos seis meses, contando o atual. */
    private trend(user: DemoUser) {
        const today = toDateOnly(new Date());
        const expired = this.data.batches.filter((batch) => batch.expirationDate < today && (!user.storeId || batch.storeId === user.storeId));
        return [5, 4, 3, 2, 1, 0].map((monthsAgo) => {
            const month = subMonths(startOfMonth(new Date()), monthsAgo);
            const label = format(month, 'LLL', { locale: ptBR });
            return {
                month: label.charAt(0).toUpperCase() + label.slice(1, 3),
                year: format(month, 'yyyy'),
                vencimentos: expired.filter(({ expirationDate }) => expirationDate.startsWith(format(month, 'yyyy-MM'))).length,
            };
        });
    }

    private importProducts(user: DemoUser, rows: Record<string, unknown>[]) {
        if (user.role === 'employee') fail(403, 'Só gerente e supervisor importam produtos');
        const errors: string[] = [];
        rows.forEach((row, index) => {
            const ean = String(row.EAN ?? row['Código Barras'] ?? '').replace(/\D/g, '');
            const description = String(row['Descrição'] ?? '').trim();
            if (ean.length < 8 || !description) {
                errors.push(`Linha ${index + 1}: EAN ou descrição inválidos`);
                return;
            }
            const product = { ean, description, averageCost: Number(row.Custo) || 0, stockCurve: 'C' as const, unitsPerPackage: null };
            const existing = this.data.products.find((item) => item.ean === ean);
            if (existing) Object.assign(existing, product);
            else this.data.products.push({ id: this.id('produto'), ...product });
        });
        return { success: errors.length === 0, imported: rows.length - errors.length, errors };
    }

    /** Ninguém altera um perfil acima do próprio; o gerente só cuida de colaboradores. */
    private assertCanManage(user: DemoUser, role: UserRole): void {
        const allowed = user.role === 'supervisor' || (user.role === 'store_manager' && role === 'employee');
        if (!allowed) fail(403, 'Seu perfil não pode alterar este usuário');
    }

    private page<T>(query: URLSearchParams, items: T[]) {
        const page = Number(query.get('page') ?? 1);
        const limit = Number(query.get('limit') ?? 10);
        return {
            data: items.slice((page - 1) * limit, page * limit),
            meta: { total: items.length, page, limit, totalPages: Math.ceil(items.length / limit) },
        };
    }

    private id(prefix: string): string {
        return `${prefix}-novo-${this.nextId++}`;
    }

    /** Cópia, como numa resposta de verdade: a tela não altera os dados por engano. */
    private respond(data: unknown): HttpResponse {
        return { statusCode: 200, data: data === undefined ? null : structuredClone(data) };
    }
}
