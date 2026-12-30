const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 25.2 vira "R$ 25,20". */
export function formatCurrency(value: number): string {
    // O Intl separa o símbolo com espaço não separável, que o PDF não desenha.
    return brl.format(value).replace(/\u00a0/g, ' ');
}
