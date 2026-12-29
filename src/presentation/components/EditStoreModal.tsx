import { useState, useEffect } from 'react';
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
import { Switch } from '@/shared/ui/switch';
import { Loader2, Settings, Store as StoreIcon } from 'lucide-react';
import { toast } from '../hooks/use-toast';
import { Store, StoreService } from '../../application/services/StoreService';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';

interface EditStoreModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    store: Store | null;
}

export const EditStoreModal = ({ open, onClose, onSuccess, store }: EditStoreModalProps) => {
    const [name, setName] = useState('');
    const [active, setActive] = useState(true);
    const [isLoading, setIsLoading] = useState(false);

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
    const httpClient = new AuthenticatedHttpClient(
        new FetchHttpClient(API_BASE_URL),
        () => localStorage.getItem('datacheck_token')
    );
    const storeService = new StoreService(httpClient);

    useEffect(() => {
        if (store) {
            setName(store.name);
            setActive(store.active);
        }
    }, [store]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!store) return;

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
            await storeService.update(store.id, {
                name: name.trim(),
                active
            });

            toast({
                title: "Loja atualizada!",
                description: `As alterações em ${name} foram salvas.`,
            });

            onSuccess();
            onClose();
        } catch (error: any) {
            toast({
                title: "Erro ao atualizar loja",
                description: error.message || "Tente novamente.",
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
                        <Settings className="w-5 h-5 text-primary" />
                        Configurar Loja
                    </DialogTitle>
                    <DialogDescription>
                        Altere as informações cadastrais e o status da filial.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 mt-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-store-name">Nome da Loja</Label>
                        <Input
                            id="edit-store-name"
                            placeholder="Ex: Matriz - Centro"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border/50">
                        <div className="space-y-0.5">
                            <Label className="text-base">Status da Loja</Label>
                            <p className="text-sm text-muted-foreground">
                                {active ? 'Loja operacional e visível' : 'Loja desativada/em manutenção'}
                            </p>
                        </div>
                        <Switch
                            checked={active}
                            onCheckedChange={setActive}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isLoading} className="shadow-lg shadow-primary/20">
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                'Salvar Alterações'
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
