import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/shared/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/shared/ui/select';
import { Loader2, Package, CheckCircle2 } from 'lucide-react';
import { toast } from '../hooks/use-toast';

interface ProductRegisterModalProps {
    open: boolean;
    onClose: () => void;
    ean: string;
    onSuccess: (product: {
        ean: string;
        description: string;
        averageCost: number;
        stockCurve: 'A' | 'B' | 'C';
        id?: string;
    }) => void;
}

const ProductRegisterModal = ({ open, onClose, ean, onSuccess }: ProductRegisterModalProps) => {
    const [description, setDescription] = useState('');
    const [averageCost, setAverageCost] = useState('');
    const [stockCurve, setStockCurve] = useState<'A' | 'B' | 'C' | ''>('');
    const [unitsPerPackage, setUnitsPerPackage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Apenas descrição é obrigatória (EAN já vem preenchido)
        if (!description) {
            toast({
                title: "Campo obrigatório",
                description: "Preencha a descrição do produto.",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);

        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

        try {
            const token = localStorage.getItem('datacheck_token');
            const response = await fetch(`${API_BASE_URL}/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    ean,
                    description,
                    price: averageCost ? parseFloat(averageCost.replace(',', '.')) : 0, // Backend espera 'price' ou 'averageCost'? Verificarei Schema. Assumindo mapeamento correto no backend ou ajustando aqui.
                    averageCost: averageCost ? parseFloat(averageCost.replace(',', '.')) : 0,
                    stockCurve,
                    unitsPerPackage: unitsPerPackage ? parseInt(unitsPerPackage, 10) : null,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                setIsSuccess(true);

                // CRITICAL FIX: Atualizar foundProduct IMEDIATAMENTE
                // para permitir registro de lote sem delay
                const productData = {
                    ean,
                    description,
                    averageCost: averageCost ? parseFloat(averageCost.replace(',', '.')) : 0,
                    stockCurve: (stockCurve || 'C') as 'A' | 'B' | 'C',
                    id: data.id || data.productId // Captura o ID retornado
                };

                onSuccess(productData);

                toast({
                    title: "Produto cadastrado!",
                    description: `${description} foi adicionado ao sistema.`,
                });

                // Aguardar 1.5s apenas para fechar o modal (UX)
                setTimeout(() => {
                    handleClose();
                }, 1500);
            } else {
                toast({
                    title: "Erro ao cadastrar",
                    description: data.message || "Ocorreu um erro. Tente novamente.",
                    variant: "destructive",
                });
            }
        } catch (error) {
            console.error(error);
            toast({
                title: "Erro de conexão",
                description: "Verifique se o servidor está rodando.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setDescription('');
        setAverageCost('');
        setStockCurve('');
        setUnitsPerPackage('');
        setIsSuccess(false);
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-[425px]">
                {isSuccess ? (
                    <div className="py-8 text-center animate-scale-in">
                        <CheckCircle2 className="w-16 h-16 text-status-safe mx-auto mb-4" />
                        <h3 className="text-lg font-semibold">Produto Cadastrado!</h3>
                        <p className="text-muted-foreground mt-2">
                            Agora você pode registrar a validade.
                        </p>
                    </div>
                ) : (
                    <>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Package className="w-5 h-5 text-primary" />
                                Cadastrar Novo Produto
                            </DialogTitle>
                            <DialogDescription>
                                Produto não encontrado. Preencha os dados abaixo para cadastrá-lo.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            {/* EAN (readonly) */}
                            <div className="space-y-2">
                                <Label htmlFor="modal-ean">Código EAN</Label>
                                <Input
                                    id="modal-ean"
                                    value={ean}
                                    className="font-mono bg-muted/50"
                                    readOnly
                                    disabled
                                />
                            </div>

                            {/* Descrição */}
                            <div className="space-y-2">
                                <Label htmlFor="modal-description">Descrição do Produto *</Label>
                                <Input
                                    id="modal-description"
                                    placeholder="Ex: Paracetamol 500mg 20 comprimidos"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    required
                                />
                            </div>

                            {/* Custo Médio (opcional) */}
                            <div className="space-y-2">
                                <Label htmlFor="modal-cost">Custo Médio (R$) <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                                <Input
                                    id="modal-cost"
                                    type="text"
                                    placeholder="0,00"
                                    value={averageCost}
                                    onChange={(e) => setAverageCost(e.target.value)}
                                    className="font-mono"
                                    inputMode="decimal"
                                />
                            </div>

                            {/* Curva de Estoque (opcional) */}
                            <div className="space-y-2">
                                <Label>Curva de Estoque <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                                <Select value={stockCurve} onValueChange={(v) => setStockCurve(v as 'A' | 'B' | 'C')}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione a curva" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="A">
                                            <span className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-status-safe" />
                                                Curva A - Alta rotatividade
                                            </span>
                                        </SelectItem>
                                        <SelectItem value="B">
                                            <span className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-status-warning" />
                                                Curva B - Média rotatividade
                                            </span>
                                        </SelectItem>
                                        <SelectItem value="C">
                                            <span className="flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-status-danger" />
                                                Curva C - Baixa rotatividade
                                            </span>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Unidades por Embalagem (opcional) */}
                            <div className="space-y-2">
                                <Label htmlFor="modal-units">Unidades por Embalagem <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                                <Input
                                    id="modal-units"
                                    type="number"
                                    placeholder="Ex: 60 (comprimidos por caixa)"
                                    value={unitsPerPackage}
                                    onChange={(e) => setUnitsPerPackage(e.target.value)}
                                    className="font-mono"
                                    min="1"
                                    inputMode="numeric"
                                />
                                <p className="text-xs text-muted-foreground">
                                    Informe quantos comprimidos/unidades vêm na embalagem para cálculo preciso de consumo.
                                </p>
                            </div>

                            <DialogFooter className="mt-6">
                                <Button type="button" variant="outline" onClick={handleClose}>
                                    Cancelar
                                </Button>
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Cadastrando...
                                        </>
                                    ) : (
                                        'Cadastrar Produto'
                                    )}
                                </Button>
                            </DialogFooter>
                        </form>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ProductRegisterModal;
