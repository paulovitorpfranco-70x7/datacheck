import { Button } from '@/shared/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/shared/ui/dialog';
import { AlertCircle } from 'lucide-react';
import { RiskAnalysisResult } from '@/domain/rules/RiskCalculator';

interface RiskAlertModalProps {
    data: RiskAnalysisResult | null;
    onClose: () => void;
    onConfirm: () => void;
    isSubmitting: boolean;
}

export const RiskAlertModal = ({ data, onClose, onConfirm, isSubmitting }: RiskAlertModalProps) => {
    if (!data) return null;

    return (
        <Dialog open={!!data} onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-destructive">
                        <AlertCircle className="w-5 h-5" />
                        Atenção: Risco Detectado
                    </DialogTitle>
                    <DialogDescription>
                        O produto pode não ser consumido a tempo antes do vencimento.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="p-3 bg-muted rounded-lg space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Produto:</span>
                            <span className="font-medium text-right">{data.productName}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Embalagem:</span>
                            <span className="font-medium">
                                {data.quantity} cx
                                {data.unitsInPackage ? ` (${data.unitsInPackage} un/cx)` : ''}
                            </span>
                        </div>
                        <hr className="border-muted-foreground/20" />
                        <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Total Estimado:</span>
                            <span className="font-bold text-lg">{data.totalUnits} unidades</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Dias Restantes:</span>
                            <span className={`font-bold text-lg ${data.daysRemaining < 30 ? 'text-destructive' : ''}`}>
                                {data.daysRemaining} dias
                            </span>
                        </div>
                    </div>

                    <div className="text-sm bg-orange-100 text-orange-800 p-3 rounded-md border border-orange-200">
                        ⚠️ <strong>Análise:</strong>
                        {data.isLargePackage
                            ? " Embalagem com muitas unidades e validade curta."
                            : " Quantidade total maior que os dias restantes."}
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={onClose}>
                        Cancelar
                    </Button>
                    <Button variant="destructive" onClick={onConfirm} disabled={isSubmitting}>
                        {isSubmitting ? 'Registrando...' : 'Registrar Mesmo Assim'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
