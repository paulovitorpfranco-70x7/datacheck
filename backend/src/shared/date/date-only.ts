/**
 * Datas sem hora, como texto yyyy-MM-dd.
 *
 * "Hoje" é o dia no fuso da loja, não no do servidor: em UTC, um lote venceria
 * às 21h da véspera no horário de Brasília.
 */
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function today(now: Date = new Date()): string {
    // O formato en-CA é yyyy-MM-dd
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: process.env.APP_TIMEZONE || 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
}

export function addDays(date: string, days: number): string {
    return new Date(Date.parse(date) + days * DAY_IN_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
    return Math.round((Date.parse(to) - Date.parse(from)) / DAY_IN_MS);
}
