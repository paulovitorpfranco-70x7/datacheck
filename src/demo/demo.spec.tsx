import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Abre as telas de verdade no modo demonstração, do login à retirada.
 */
describe('demonstração', () => {
    beforeAll(() => {
        vi.stubEnv('VITE_DEMO', 'true');
        window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
        window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as never;
        Element.prototype.scrollIntoView ??= () => {};
    });

    beforeEach(() => {
        vi.resetModules();
        localStorage.clear();
        window.history.pushState({}, '', '/login');
    });

    afterEach(cleanup);

    async function enterAs(profile: string, path = '/dashboard') {
        const { default: App } = await import('@/presentation/app/App');
        render(<App />);
        fireEvent.click(await screen.findByRole('button', { name: new RegExp(`Entrar como ${profile}`) }));
        await waitFor(() => expect(window.location.pathname).toBe('/dashboard'));
        if (path !== '/dashboard') {
            cleanup();
            window.history.pushState({}, '', path);
            render(<App />);
        }
    }

    it.each([
        ['/controle', 'Protetor solar FPS 50 200ml'],
        ['/outras-filiais', 'Omeprazol 20mg 28 cápsulas'],
        ['/retirados', 'Promoção no balcão'],
        ['/gerente', 'Bia Vendedora'],
        ['/usuarios', 'Rui Gerente'],
        ['/lojas', 'Loja Centro (exemplo)'],
        ['/importar', 'Importar'],
        ['/cadastro', 'EAN'],
    ])('o gerente abre %s com dados', async (path, text) => {
        await enterAs('Gerente', path);
        expect((await screen.findAllByText(new RegExp(text.replace(/[()]/g, '\\$&')), {}, { timeout: 4000 })).length).toBeGreaterThan(0);
    });

    it('a vendedora não vê a tela de gerente nem os lotes dos outros', async () => {
        await enterAs('Vendedora', '/controle');
        expect((await screen.findAllByText('Dipirona 500mg 10 comprimidos')).length).toBeGreaterThan(0);
        expect(screen.queryByText('Protetor solar FPS 50 200ml')).toBeNull();
    });
});
