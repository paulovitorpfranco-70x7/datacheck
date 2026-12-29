const PROFILES = [
    { matricula: '2001', role: 'Gerente', sees: 'vê a loja dele' },
    { matricula: '1000', role: 'Supervisora', sees: 'vê as duas lojas' },
    { matricula: '3001', role: 'Vendedora', sees: 'vê os lotes que cadastrou' },
];

/** Atalhos de entrada, mostrados só no modo demonstração. */
export function DemoProfiles({ onSelect, disabled }: { onSelect: (matricula: string) => void; disabled: boolean }) {
    return (
        <section className="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4" aria-label="Demonstração">
            <h2 className="text-sm font-semibold text-foreground">Demonstração com dados fictícios</h2>
            <p className="mt-1 text-xs text-muted-foreground">
                Entre com um perfil, sem senha. O que você mudar some ao recarregar a página.
            </p>
            <div className="mt-3 grid gap-2">
                {PROFILES.map(({ matricula, role, sees }) => (
                    <button
                        key={matricula}
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelect(matricula)}
                        className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-left text-sm transition-colors hover:border-primary disabled:opacity-50"
                    >
                        <span className="font-medium">Entrar como {role}</span>
                        <span className="text-xs text-muted-foreground">{sees}</span>
                    </button>
                ))}
            </div>
        </section>
    );
}
