import { useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card';
import { Camera, Package, Save, CheckCircle2, ArrowRightLeft } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import ProductRegisterModal from '../components/ProductRegisterModal';
import { BarcodeScanner } from '../components/scanner/BarcodeScanner';
import { useBatchForm } from '../hooks/useBatchForm';
import { RiskAlertModal } from '../components/RiskAlertModal';
import { ProductNotFoundAlert } from '../components/ProductNotFoundAlert';
import { toast } from '../hooks/use-toast';
import { Badge } from '@/shared/ui/badge';
import { useMemo } from 'react';
import { differenceInCalendarDays, format } from 'date-fns';
import { calculateStatus } from '@/domain/rules/batchStatus';
import { statusColors, statusLabels } from '../shared/batchStatusStyle';
import { parseDateOnly } from '@/lib/dateOnly';

const RegisterExternalBatch = () => {
    const navigate = useNavigate();
    const {
        ean, setEan,
        quantity, setQuantity,
        expirationDate, setExpirationDate,
        arrivalDate, setArrivalDate,
        originStoreName, setOriginStoreName,
        foundProduct, lookupStatus,
        isSubmitting, isFormValid,
        showScanner, setShowScanner,
        showProductModal, setShowProductModal,
        riskAlertData,
        submit, confirmRisk, closeRiskAlert,
        onProductRegistered
    } = useBatchForm({ isExternal: true });

    // Preview Logic
    const previewStatus = useMemo(() => {
        if (!expirationDate) return null;
        const daysRemaining = differenceInCalendarDays(expirationDate, new Date());
        return {
            days: daysRemaining,
            status: calculateStatus(daysRemaining),
        };
    }, [expirationDate]);

    return (
        <AppLayout title="Entrada de Outras Filiais" showBack={true} backTo="/outras-filiais">
            <div className="max-w-2xl mx-auto animate-fade-up">

                <Card className="border-0 shadow-card bg-gradient-to-br from-card to-blue-50/10">
                    <CardHeader>
                        <CardTitle className="text-xl font-semibold flex items-center gap-2 text-blue-600">
                            <ArrowRightLeft className="w-5 h-5" />
                            Entrada de Outras Filiais
                        </CardTitle>
                        <CardDescription>
                            Registre produtos próximos ao vencimento que vieram de transferência
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            {/* EAN Section */}
                            <div className="space-y-2">
                                <Label htmlFor="ean">Código EAN</Label>
                                <div className="relative">
                                    <Input
                                        id="ean"
                                        placeholder="7891234567890"
                                        value={ean}
                                        onChange={(e) => setEan(e.target.value)}
                                        className="h-11 pr-12 font-mono border-blue-100 focus-visible:ring-blue-500"
                                        required
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors active:scale-95 touch-manipulation"
                                        title="Escanear código de barras"
                                        onClick={() => setShowScanner(true)}
                                    >
                                        <Camera className="w-5 h-5 text-blue-600" />
                                    </button>
                                </div>

                                {/* Status Feedback */}
                                {lookupStatus === 'loading' && (
                                    <div className="flex items-center gap-2 text-muted-foreground animate-fade-in">
                                        <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                        <span className="text-sm font-medium">Buscando produto...</span>
                                    </div>
                                )}
                                {lookupStatus === 'found' && (
                                    <div className="flex items-center gap-2 text-status-safe animate-fade-in">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span className="text-sm font-medium">Produto encontrado</span>
                                    </div>
                                )}
                            </div>

                            {/* Product Not Found Action */}
                            {lookupStatus === 'not-found' && (
                                <ProductNotFoundAlert onRegisterClick={() => setShowProductModal(true)} />
                            )}

                            {/* Found Product Form Fields */}
                            {foundProduct && (
                                <div className="space-y-4 animate-fade-in">
                                    <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-100">
                                        <p className="text-xs text-blue-600 font-medium mb-1">Produto encontrado</p>
                                        <p className="text-sm font-medium text-foreground">{foundProduct.description}</p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="quantity">Quantidade</Label>
                                            <Input
                                                id="quantity"
                                                type="number"
                                                min="1"
                                                placeholder="0"
                                                value={quantity}
                                                onChange={(e) => setQuantity(e.target.value)}
                                                className="h-11"
                                                required
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="arrival">Data de Chegada (na loja)</Label>
                                            <Input
                                                id="arrival"
                                                type="date"
                                                value={arrivalDate ? format(arrivalDate, "yyyy-MM-dd") : ""}
                                                onChange={(e) => e.target.value && setArrivalDate(parseDateOnly(e.target.value))}
                                                className="h-11"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="originStore">Loja de Origem</Label>
                                        <Input
                                            id="originStore"
                                            placeholder="Ex: Filial 02 - Centro"
                                            value={originStoreName}
                                            onChange={(e) => setOriginStoreName(e.target.value)}
                                            className="h-11 border-blue-100 focus-visible:ring-blue-500"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="expiration">Data de Validade</Label>
                                        <Input
                                            id="expiration"
                                            type="text"
                                            placeholder="DD/MM/AAAA"
                                            className="h-11"
                                            inputMode="numeric"
                                            maxLength={10}
                                            onChange={(e) => {
                                                let value = e.target.value.replace(/\D/g, '');
                                                if (value.length > 2) value = value.slice(0, 2) + '/' + value.slice(2);
                                                if (value.length > 5) value = value.slice(0, 5) + '/' + value.slice(5);
                                                e.target.value = value;
                                                if (value.length === 10) {
                                                    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                                                    if (match) {
                                                        const [, day, month, year] = match;
                                                        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                                                        if (!isNaN(date.getTime()) && date.getDate() === parseInt(day)) {
                                                            if (date > new Date()) {
                                                                setExpirationDate(date);
                                                                e.target.blur();
                                                                toast({ title: "Data válida!", description: `Vencimento: ${value}` });
                                                            } else {
                                                                toast({
                                                                    title: "Data inválida",
                                                                    description: "A data deve ser futura.",
                                                                    variant: "destructive"
                                                                });
                                                            }
                                                        }
                                                    }
                                                } else {
                                                    if (expirationDate) setExpirationDate(undefined);
                                                }
                                            }}
                                        />
                                        {expirationDate && (
                                            <p className="text-xs text-status-safe flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" />
                                                Vence em: {format(expirationDate, "dd/MM/yyyy")}
                                            </p>
                                        )}
                                    </div>

                                    {/* Visual Preview Badge */}
                                    {previewStatus && (
                                        <div className={`
                       p-4 rounded-xl border-2 transition-all animate-scale-in flex justify-between items-center
                       ${previewStatus.status === 'safe' ? 'bg-status-safe/10 border-status-safe/30' : ''}
                       ${previewStatus.status === 'warning' ? 'bg-status-warning/10 border-status-warning/30' : ''}
                       ${previewStatus.status === 'danger' ? 'bg-status-danger/10 border-status-danger/30' : ''}
                       ${previewStatus.status === 'expired' ? 'bg-status-expired/10 border-status-expired/30' : ''}
                     `}>
                                            <div>
                                                <p className="text-sm font-medium">Status Previsto</p>
                                                <p className="text-xs opacity-80">{previewStatus.days} dias restantes</p>
                                            </div>
                                            <Badge className={`${statusColors[previewStatus.status]} border-0`}>
                                                {statusLabels[previewStatus.status]}
                                            </Badge>
                                        </div>
                                    )}
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="w-full h-12 text-base font-medium gap-2 bg-blue-600 hover:bg-blue-700"
                                disabled={!isFormValid || isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Salvando...
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        Registrar Entrada Externa
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>

            {/* Modals and Scanners */}
            {showScanner && (
                <BarcodeScanner
                    onScanSuccess={(code) => {
                        if (navigator.vibrate) navigator.vibrate(200);
                        setEan(code);
                        setShowScanner(false);
                        toast({ title: "Código detectado!", description: code });
                    }}
                    onClose={() => setShowScanner(false)}
                />
            )}

            <ProductRegisterModal
                open={showProductModal}
                onClose={() => setShowProductModal(false)}
                ean={ean}
                onSuccess={(product) => {
                    onProductRegistered({
                        ean: product.ean,
                        description: product.description,
                        price: product.averageCost,
                        id: product.id
                    });
                }}
            />

            <RiskAlertModal
                data={riskAlertData}
                isSubmitting={isSubmitting}
                onClose={closeRiskAlert}
                onConfirm={confirmRisk}
            />
        </AppLayout>
    );
};

export default RegisterExternalBatch;
