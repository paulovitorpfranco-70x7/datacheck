export interface RiskAnalysisResult {
    productName: string;
    quantity: number;
    unitsInPackage: number | null;
    daysRemaining: number;
    totalUnits: number;
    isLargePackage: boolean;
}

export interface RiskAnalysisInput {
    description: string;
    quantity: number;
    expirationDate: Date;
    currentDate?: Date;
}

/**
 * Calculadora de Risco de Vencimento
 * 
 * Determina se há risco do produto vencer antes de ser consumido
 * baseando-se na quantidade total vs dias restantes.
 */
export class RiskCalculator {
    static analyze(input: RiskAnalysisInput): RiskAnalysisResult | null {
        const { description, quantity, expirationDate, currentDate = new Date() } = input;

        // Calcular dias restantes
        const diffTime = expirationDate.getTime() - currentDate.getTime();
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Extrair unidades da embalagem (Regex logic moved from presentation)
        const match = description.match(/(\d+)\s*(cps|cp|cpr|comp|comprimidos|caps|capsulas|ml|un|unidades)/i);
        const unitsInPackage = match ? parseInt(match[1], 10) : null;

        const totalUnits = unitsInPackage ? (quantity * unitsInPackage) : quantity;

        // Regra 1: Quantidade total maior que dias restantes (consumo impossível de 1/dia)
        const isLikelyRisk = totalUnits > Math.max(0, daysRemaining);

        // Regra 2: Embalagem grande (>30) com validade curta (<30 dias)
        const isLargePackageRisk = unitsInPackage !== null && unitsInPackage > 30 && daysRemaining < 30;

        if (isLikelyRisk || isLargePackageRisk) {
            return {
                productName: description,
                quantity,
                unitsInPackage,
                daysRemaining,
                totalUnits,
                isLargePackage: !!isLargePackageRisk
            };
        }

        return null;
    }
}
