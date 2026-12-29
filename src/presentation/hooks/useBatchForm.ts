
import { useState } from 'react';
import { useProductLookup } from './useProductLookup';
import { RiskCalculator, RiskAnalysisResult } from '@/domain/rules/RiskCalculator';
import { toast } from '../hooks/use-toast';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
);

export function useBatchForm(options: { isExternal?: boolean } = {}) {
    const [ean, setEan] = useState('');
    const [quantity, setQuantity] = useState('');
    const [expirationDate, setExpirationDate] = useState<Date>();
    const [arrivalDate, setArrivalDate] = useState<Date>(new Date());
    const [originStoreName, setOriginStoreName] = useState('');
    const [riskAlertData, setRiskAlertData] = useState<RiskAnalysisResult | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { isExternal = false } = options;

    // UI state
    const [showScanner, setShowScanner] = useState(false);
    const [showProductModal, setShowProductModal] = useState(false);

    const { foundProduct, lookupStatus, setManualProduct } = useProductLookup(ean);

    const resetForm = () => {
        setEan('');
        setQuantity('');
        setExpirationDate(undefined);
        setRiskAlertData(null);
    };

    const executeRegistration = async () => {
        if (!foundProduct || !expirationDate) return;

        setIsSubmitting(true);
        try {
            await httpClient.request<{ message?: string }>({
                method: 'POST',
                url: '/batches',
                body: {
                    ean: foundProduct.ean,
                    quantity: parseInt(quantity),
                    expirationDate: expirationDate.toISOString(),
                    isExternal,
                    arrivalDate: isExternal ? arrivalDate.toISOString() : undefined,
                    originStoreName: isExternal ? originStoreName : undefined
                },
            });

            toast({
                title: isExternal ? "Lote de outra filial registrado!" : "Validade registrada com sucesso!",
                description: `${foundProduct.description} foi adicionado ao controle.`,
            });

            resetForm();
        } catch (error: any) {
            console.error('Registration failed:', error);

            // Tentar extrair mensagem amigável do backend
            const backendMessage = error.body?.message || error.body?.error || error.message;
            const displayMessage = Array.isArray(backendMessage)
                ? backendMessage[0] // NestJS DTO validation returns array
                : backendMessage;

            toast({
                title: "Erro ao registrar",
                description: displayMessage || "Ocorreu um erro. Tente novamente.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const submit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();

        if (!foundProduct || !expirationDate) return;

        const risk = RiskCalculator.analyze({
            description: foundProduct.description,
            quantity: parseInt(quantity),
            expirationDate,
        });

        if (risk) {
            setRiskAlertData(risk);
            return;
        }

        await executeRegistration();
    };

    const confirmRisk = () => {
        setRiskAlertData(null);
        executeRegistration();
    };

    return {
        // Form Data
        ean,
        setEan,
        quantity,
        setQuantity,
        expirationDate,
        setExpirationDate,
        arrivalDate,
        setArrivalDate,
        originStoreName,
        setOriginStoreName,

        // Computed/Status
        foundProduct,
        lookupStatus,
        isSubmitting,
        isFormValid: !!foundProduct && !!quantity && !!expirationDate,

        // Modal States
        showScanner,
        setShowScanner,
        showProductModal,
        setShowProductModal,
        riskAlertData,

        // Actions
        submit,
        confirmRisk,
        closeRiskAlert: () => setRiskAlertData(null),
        onProductRegistered: setManualProduct
    };
}
