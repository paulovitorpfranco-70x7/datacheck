import { useEffect, useState } from 'react';

interface UseCountUpOptions {
    end: number;
    duration?: number;
    start?: number;
    decimals?: number;
    prefix?: string;
    suffix?: string;
}

/**
 * Hook para animar números (count-up effect)
 * 
 * @example
 * const count = useCountUp({ end: 1234, duration: 2000 });
 * <p>{count}</p>
 */
export function useCountUp({
    end,
    duration = 2000,
    start = 0,
    decimals = 0,
    prefix = '',
    suffix = '',
}: UseCountUpOptions): string {
    const [count, setCount] = useState(start);

    useEffect(() => {
        let startTimestamp: number | null = null;
        const step = (timestamp: number) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);

            // Easing function (easeOutExpo) para movimento natural
            const easeOutExpo = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

            setCount(Math.floor(easeOutExpo * (end - start) + start));

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };

        window.requestAnimationFrame(step);
    }, [end, duration, start]);

    const formattedCount = decimals > 0
        ? count.toFixed(decimals)
        : count.toString();

    return `${prefix}${formattedCount}${suffix}`;
}

/**
 * Variação para valores monetários (R$)
 */
export function useCountUpCurrency(end: number, duration = 2000): string {
    const count = useCountUp({ end, duration, start: 0 });
    return `R$ ${parseInt(count).toLocaleString('pt-BR')}`;
}

/**
 * Variação para percentuais
 */
export function useCountUpPercentage(end: number, duration = 2000): string {
    return useCountUp({ end, duration, suffix: '%', decimals: 1 });
}
