import { useState, useEffect } from 'react';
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
import { Alert, AlertDescription, AlertTitle } from '@/shared/ui/alert';
import { Info } from 'lucide-react';
import { format } from 'date-fns';

interface EditBatchModalProps {
    open: boolean;
    onClose: () => void;
    batch: {
        id: string;
        quantity: number;
        expirationDate: string;
        batchNumber: string | null;
        product: {
            ean: string;
            description: string;
        };
    } | null;
    onConfirm: (data: {
        batchId: string;
        quantity: number;
        expirationDate: string;
        batchNumber?: string;
    }) => Promise<void>;
}

export default function EditBatchModal({ open, onClose, batch, onConfirm }: EditBatchModalProps) {
    const [quantity, setQuantity] = useState('');
    const [expirationDate, setExpirationDate] = useState('');
    const [batchNumber, setBatchNumber] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (batch) {
            setQuantity(batch.quantity.toString());
            setExpirationDate(format(new Date(batch.expirationDate), 'yyyy-MM-dd'));
            setBatchNumber(batch.batchNumber || '');
        }
    }, [batch]);

    const handleSubmit = async () => {
        if (!batch || !quantity || !expirationDate) return;

        const newQuantity = parseInt(quantity);
        if (newQuantity <= 0) {
            alert('Quantidade deve ser maior que zero');
            return;
        }

        setIsSubmitting(true);
        try {
            await onConfirm({
                batchId: batch.id,
                quantity: newQuantity,
                expirationDate,
                batchNumber: batchNumber || undefined,
            });

            onClose();
        } catch (error) {
            console.error('Erro ao editar lote:', error);
            alert('Erro ao editar lote');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!batch) return null;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Editar Lote</DialogTitle>
                    <DialogDescription>
                        {batch.product.description} - EAN: {batch.product.ean}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <Alert className="border-primary/20 bg-primary/5">
                        <Info className="w-4 h-4" />
                        <AlertTitle>Informação</AlertTitle>
                        <AlertDescription>
                            Você está editando os dados deste lote.
                        </AlertDescription>
                    </Alert>

                    <div className="space-y-2">
                        <Label htmlFor="quantity">Quantidade</Label>
                        <Input
                            id="quantity"
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="Quantidade"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="expirationDate">Data de Validade</Label>
                        <Input
                            id="expirationDate"
                            type="date"
                            value={expirationDate}
                            onChange={(e) => setExpirationDate(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="batchNumber">Número do Lote (Opcional)</Label>
                        <Input
                            id="batchNumber"
                            type="text"
                            value={batchNumber}
                            onChange={(e) => setBatchNumber(e.target.value)}
                            placeholder="Ex: L123456"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={!quantity || !expirationDate || isSubmitting}
                    >
                        {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
