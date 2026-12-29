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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/shared/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '../hooks/use-toast';

interface WithdrawModalProps {
    open: boolean;
    onClose: () => void;
    batch: {
        id: string;
        quantity: number;
        product: {
            ean: string;
            description: string;
        };
    } | null;
    onConfirm: (data: {
        batchId: string;
        withdrawnQuantity: number;
        withdrawnDate: string;
        reason: string;
    }) => Promise<void>;
}

export default function WithdrawModal({ open, onClose, batch, onConfirm }: WithdrawModalProps) {
    const [quantity, setQuantity] = useState('');
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!batch || !quantity || !reason) return;

        const withdrawnQuantity = parseInt(quantity);
        if (withdrawnQuantity <= 0 || withdrawnQuantity > batch.quantity) {
            alert('Quantidade inválida');
            return;
        }

        setIsSubmitting(true);
        try {
            await onConfirm({
                batchId: batch.id,
                withdrawnQuantity,
                withdrawnDate: date,
                reason,
            });

            // Reset form
            setQuantity('');
            setReason('');
            setDate(format(new Date(), 'yyyy-MM-dd'));
            onClose();
        } catch (error: any) {
            console.error('Erro ao retirar produto:', error);

            // Tentar extrair mensagem amigável do backend
            const backendMessage = error.body?.message || error.body?.error || error.message;
            const displayMessage = Array.isArray(backendMessage)
                ? backendMessage[0]
                : backendMessage;

            toast({
                title: "Erro ao retirar",
                description: displayMessage || "Erro ao retirar produto",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!batch) return null;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Retirar Produto da Área de Vendas</DialogTitle>
                    <DialogDescription>
                        {batch.product.description} - EAN: {batch.product.ean}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <Alert variant="destructive" className="border-status-warning bg-status-warning/10">
                        <AlertCircle className="w-4 h-4" />
                        <AlertTitle>Atenção</AlertTitle>
                        <AlertDescription>
                            Este produto será removido da área de vendas.
                            <br />
                            Quantidade disponível: <strong>{batch.quantity}</strong>
                        </AlertDescription>
                    </Alert>

                    <div className="space-y-2">
                        <Label htmlFor="date">Data de Retirada</Label>
                        <Input
                            id="date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            max={format(new Date(), 'yyyy-MM-dd')}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="quantity">Quantidade a Retirar</Label>
                        <Input
                            id="quantity"
                            type="number"
                            min="1"
                            max={batch.quantity}
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder={`Máximo: ${batch.quantity}`}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="reason">Motivo</Label>
                        <Select value={reason} onValueChange={setReason}>
                            <SelectTrigger id="reason">
                                <SelectValue placeholder="Selecione o motivo" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="expiring">Próximo do vencimento</SelectItem>
                                <SelectItem value="expired">Vencido</SelectItem>
                                <SelectItem value="damaged">Danificado</SelectItem>
                                <SelectItem value="recall">Recall</SelectItem>
                                <SelectItem value="other">Outro</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleSubmit}
                        disabled={!quantity || !reason || isSubmitting}
                    >
                        {isSubmitting ? 'Retirando...' : 'Confirmar Retirada'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
