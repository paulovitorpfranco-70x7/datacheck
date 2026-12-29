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
import { Loader2, Store as StoreIcon } from 'lucide-react';
import { toast } from '../hooks/use-toast';
import { StoreService } from '../../application/services/StoreService';
import { api } from '@/infrastructure/http/api';
import { errorMessage } from '@/infrastructure/http/HttpError';

const storeService = new StoreService(api);

interface CreateStoreModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export const CreateStoreModal = ({ open, onClose, onSuccess }: CreateStoreModalProps) => {
    const [name, setName] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            toast({
                title: "Nome obrigatório",
                description: "Informe o nome da loja.",
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);

        try {
            await storeService.create(name);
            toast({
                title: "Loja criada!",
                description: `${name} foi adicionada com sucesso.`,
            });
            setName('');
            onSuccess();
            onClose();
        } catch (error) {
            toast({
                title: "Erro ao criar loja",
                description: errorMessage(error, "Tente novamente."),
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <StoreIcon className="w-5 h-5 text-primary" />
                        Cadastrar Nova Loja
                    </DialogTitle>
                    <DialogDescription>
                        Cadastre uma nova filial para vincular funcionários e produtos.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                    <div className="space-y-2">
                        <Label htmlFor="store-name">Nome da Loja</Label>
                        <Input
                            id="store-name"
                            placeholder="Ex: Matriz - Centro"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <DialogFooter className="mt-6">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                'Salvar Loja'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
