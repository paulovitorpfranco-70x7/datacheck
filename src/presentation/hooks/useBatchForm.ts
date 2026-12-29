
import { useState } from 'react';
import { useProductLookup } from './useProductLookup';
import { RiskCalculator, RiskAnalysisResult } from '@/domain/rules/RiskCalculator';
import { toast } from '../hooks/use-toast';
import { api } from '@/infrastructure/http/api';
import { toDateOnly } from '@/lib/dateOnly';
import { errorMessage } from '@/infrastructure/http/HttpError';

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
            await api.request<{ message?: string }>({
                method: 'POST',
                url: '/batches',
                body: {
                    ean: foundProduct.ean,
                    quantity: parseInt(quantity),
                    expirationDate: toDateOnly(expirationDate),
                    isExternal,
                    arrivalDate: isExternal ? toDateOnly(arrivalDate) : undefined,
                    originStoreName: isExternal ? originStoreName : undefined
                },
            });

            toast({
                title: isExternal ? "Lote de outra filial registrado!" : "Validade registrada com sucesso!",
                description: `${foundProduct.description} foi adicionado ao controle.`,
            });

            resetForm();
        } catch (error) {
            console.error('Registration failed:', error);

            toast({
                title: "Erro ao registrar",
                description: errorMessage(error, "Ocorreu um erro. Tente novamente."),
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
