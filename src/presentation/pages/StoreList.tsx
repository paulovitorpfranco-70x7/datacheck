import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Plus, Store as StoreIcon, Building2, Settings } from 'lucide-react';
import { CreateStoreModal } from '../components/CreateStoreModal';
import { EditStoreModal } from '../components/EditStoreModal';
import { Store, StoreService } from '../../application/services/StoreService';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { toast } from '../hooks/use-toast';
import { cn } from '@/lib/utils';
import AppLayout from '../components/layout/AppLayout';

export const StoreList = () => {
    const [stores, setStores] = useState<Store[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedStore, setSelectedStore] = useState<Store | null>(null);

    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
    const httpClient = new AuthenticatedHttpClient(
        new FetchHttpClient(API_BASE_URL),
        () => localStorage.getItem('datacheck_token')
    );
    const storeService = new StoreService(httpClient);

    const fetchStores = async () => {
        setIsLoading(true);
        try {
            const data = await storeService.list();
            setStores(data);
        } catch (error) {
            console.error(error);
            toast({
                title: "Erro ao carregar lojas",
                description: "Não foi possível buscar a lista de lojas.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchStores();
    }, []);

    const handleEditClick = (store: Store) => {
        setSelectedStore(store);
        setIsEditModalOpen(true);
    };

    return (
        <AppLayout title="Gerenciamento de Lojas" showBack={true} backTo="/gerente">
            <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <Building2 className="w-8 h-8 text-primary" />
                            Minhas Lojas
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Visualize e gerencie as filiais da sua rede farmacêutica.
                        </p>
                    </div>
                    <Button onClick={() => setIsCreateModalOpen(true)} className="w-full sm:w-auto shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all">
                        <Plus className="w-4 h-4 mr-2" />
                        Nova Loja
                    </Button>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {isLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <Card key={i} className="animate-pulse border-border/50">
                                <CardHeader className="h-24 bg-muted/30 rounded-t-xl" />
                                <CardContent className="h-24" />
                            </Card>
                        ))
                    ) : stores.length === 0 ? (
                        <div className="col-span-full text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed border-border/50 animate-fade-up">
                            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <StoreIcon className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h3 className="text-xl font-semibold">Nenhuma loja cadastrada</h3>
                            <p className="text-muted-foreground mb-6 max-w-xs mx-auto">
                                Cadastre sua primeira loja para começar a vincular usuários e gerenciar validades.
                            </p>
                            <Button onClick={() => setIsCreateModalOpen(true)} variant="outline" className="hover-lift">
                                Cadastrar Primeira Loja
                            </Button>
                        </div>
                    ) : (
                        stores.map((store, index) => (
                            <Card
                                key={store.id}
                                className="group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-border/50 overflow-hidden animate-fade-up"
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-muted/10 group-hover:bg-primary/5 transition-colors">
                                    <div className="space-y-1">
                                        <CardTitle className="text-xl font-bold group-hover:text-primary transition-colors">
                                            {store.name}
                                        </CardTitle>
                                        <div className="text-[10px] font-mono text-muted-foreground/60">
                                            UID: {store.id.substring(0, 8)}...
                                        </div>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-background border border-border/50 flex items-center justify-center group-hover:border-primary/30 transition-all shadow-sm">
                                        <StoreIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                    </div>
                                </CardHeader>
                                <CardContent className="pt-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className={cn(
                                                "w-2.5 h-2.5 rounded-full",
                                                store.active ? "bg-status-safe animate-pulse" : "bg-status-expired"
                                            )} />
                                            <span className="text-sm font-semibold">
                                                {store.active ? 'Operacional' : 'Inativa'}
                                            </span>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-xs h-8 hover:bg-primary/10 hover:text-primary gap-1.5"
                                            onClick={() => handleEditClick(store)}
                                        >
                                            <Settings className="w-3.5 h-3.5" />
                                            Configurar
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                <CreateStoreModal
                    open={isCreateModalOpen}
                    onClose={() => setIsCreateModalOpen(false)}
                    onSuccess={fetchStores}
                />

                <EditStoreModal
                    open={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    onSuccess={fetchStores}
                    store={selectedStore}
                />
            </div>
        </AppLayout>
    );
};
