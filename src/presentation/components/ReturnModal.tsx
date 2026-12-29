import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Checkbox } from '@/shared/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { toast } from '../hooks/use-toast';

interface ReturnModalProps {
    open: boolean;
    onClose: () => void;
    withdrawal: {
        id: string;
        withdrawnQuantity: number;
        batch: {
            expirationDate: string;
            product: {
                ean: string;
                name: string;
            };
        };
    } | null;
    onConfirm: (data: {
        withdrawalId: string;
        returnedQuantity: number;
        returnedBy: string;
        returnedDate: string;
        returnReason?: string;
    }) => Promise<void>;
}

export default function ReturnModal({ open, onClose, withdrawal, onConfirm }: ReturnModalProps) {
    const [quantity, setQuantity] = useState('');
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [returnReason, setReturnReason] = useState('');
    const [confirmed, setConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const daysRemaining = withdrawal
        ? differenceInDays(new Date(withdrawal.batch.expirationDate), new Date())
        : 0;

    const isExpired = daysRemaining < 0;
    const isNearExpiration = daysRemaining <= 30 && daysRemaining >= 0;

    const handleSubmit = async () => {
        if (!withdrawal || !quantity || !confirmed) return;

        const returnedQuantity = parseInt(quantity);
        if (returnedQuantity <= 0 || returnedQuantity > withdrawal.withdrawnQuantity) {
            alert('Quantidade inválida');
            return;
        }

        if (isExpired) {
            alert('ERRO: Produto vencido não pode retornar à venda!');
            return;
        }

        setIsSubmitting(true);
        try {
            await onConfirm({
                withdrawalId: withdrawal.id,
                returnedQuantity,
                returnedDate: date,
                returnedBy: 'Usuário Atual', // Provisório, o service já sobrepõe
                returnReason: returnReason,
            });

            // Reset form
            setQuantity('');
            setReturnReason('');
            setConfirmed(false);
            setDate(format(new Date(), 'yyyy-MM-dd'));
            onClose();
        } catch (error: any) {
            console.error('Erro ao retornar produto:', error);

            // Tentar extrair mensagem amigável do backend
            const backendMessage = error.body?.message || error.body?.error || error.message;
            const displayMessage = Array.isArray(backendMessage)
                ? backendMessage[0]
                : backendMessage;

            toast({
                title: "Erro ao retornar",
                description: displayMessage || "Erro ao retornar produto",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!withdrawal) return null;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Retornar Produto à Área de Vendas</DialogTitle>
                    <DialogDescription className="text-status-warning font-medium">
                        ⚠️ ATENÇÃO: Verifique a validade antes de retornar!
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Alerta de Validade */}
                    <Alert
                        variant="destructive"
                        className={
                            isExpired
                                ? 'border-status-expired bg-status-expired/10'
                                : isNearExpiration
                                    ? 'border-status-warning bg-status-warning/10'
                                    : 'border-status-safe bg-status-safe/10'
                        }
                    >
                        <AlertTriangle className="w-4 h-4" />
                        <AlertTitle>Verificação Obrigatória</AlertTitle>
                        <AlertDescription>
                            <p className="font-medium">{withdrawal.batch.product.name}</p>
                            <p className="text-sm mt-1">
                                Validade: {format(new Date(withdrawal.batch.expirationDate), 'dd/MM/yyyy')}
                                {' '}
                                <span className={
                                    isExpired
                                        ? 'text-status-expired font-bold'
                                        : isNearExpiration
                                            ? 'text-status-warning font-bold'
                                            : 'text-status-safe font-bold'
                                }>
                                    ({isExpired ? 'VENCIDO' : `${daysRemaining} dias restantes`})
                                </span>
                            </p>
                            {isExpired && (
                                <p className="text-status-expired font-bold mt-2">
                                    ❌ PRODUTO VENCIDO - NÃO PODE RETORNAR À VENDA
                                </p>
                            )}
                        </AlertDescription>
                    </Alert>

                    {/* Produto Info */}
                    <div className="p-3 rounded-lg bg-muted/30 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">EAN</p>
                        <p className="text-sm font-medium">{withdrawal.batch.product.ean}</p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="return-date">Data de Retorno</Label>
                        <Input
                            id="return-date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            max={format(new Date(), 'yyyy-MM-dd')}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="return-quantity">Quantidade a Retornar</Label>
                        <Input
                            id="return-quantity"
                            type="number"
                            min="1"
                            max={withdrawal.withdrawnQuantity}
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder={`Máximo: ${withdrawal.withdrawnQuantity}`}
                            disabled={isExpired}
                        />
                    </div>

                    {/* Checkbox de Confirmação */}
                    <div className="flex items-start space-x-3 p-4 rounded-lg border-2 border-status-warning bg-status-warning/5">
                        <Checkbox
                            id="confirm"
                            checked={confirmed}
                            onCheckedChange={(checked) => setConfirmed(checked as boolean)}
                            disabled={isExpired}
                        />
                        <div className="grid gap-1.5 leading-none">
                            <label
                                htmlFor="confirm"
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                            >
                                Confirmo que verifiquei a validade
                            </label>
                            <p className="text-xs text-muted-foreground">
                                Declaro que o produto está dentro do prazo de validade e pode ser vendido com segurança.
                            </p>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={!quantity || !confirmed || isExpired || isSubmitting}
                        className="bg-status-safe hover:bg-status-safe/90"
                    >
                        {isSubmitting ? 'Retornando...' : 'Retornar à Venda'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
