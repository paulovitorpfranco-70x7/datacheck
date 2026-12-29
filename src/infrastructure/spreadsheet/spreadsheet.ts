import { rowsToObjects, type Cell } from './rowsToObjects';

// As bibliotecas só são baixadas quando alguém usa a planilha.

export async function readSpreadsheet(file: File): Promise<Record<string, Cell>[]> {
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
        throw new Error('Use um arquivo .xlsx. No Excel ou no LibreOffice, escolha "Salvar como" e o formato .xlsx.');
    }

    const { readSheet } = await import('read-excel-file/browser');
    return rowsToObjects((await readSheet(file)) as Cell[][]);
}

export async function downloadSpreadsheet(rows: Record<string, string | number>[], fileName: string): Promise<void> {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const titles = Object.keys(rows[0] ?? {});

    await writeExcelFile([
        titles.map((title) => ({ value: title, fontWeight: 'bold' as const })),
        ...rows.map((row) => titles.map((title) => ({ value: row[title] }))),
    ]).toFile(`${fileName}.xlsx`);
}
