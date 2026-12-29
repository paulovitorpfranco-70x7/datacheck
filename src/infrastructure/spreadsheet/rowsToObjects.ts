export type Cell = string | number | boolean | Date | null;

/**
 * Transforma as linhas da planilha em objetos, usando a primeira como cabeçalho.
 * Colunas sem título e linhas vazias são ignoradas.
 */
export function rowsToObjects(rows: Cell[][]): Record<string, Cell>[] {
    const [header, ...lines] = rows;
    if (!header) return [];

    const titles = header.map((title) => String(title ?? '').trim());

    return lines
        .map((line) => {
            const entries: [string, Cell][] = [];
            titles.forEach((title, index) => {
                const value = line[index];
                if (title && value !== null && value !== undefined && value !== '') {
                    entries.push([title, value]);
                }
            });
            return Object.fromEntries(entries);
        })
        .filter((row) => Object.keys(row).length > 0);
}
