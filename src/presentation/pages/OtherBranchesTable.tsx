import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Badge } from '@/shared/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from '@/shared/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/shared/ui/dialog';
import {
    Search,
    Plus,
    Filter,
    MoreVertical,
    Pencil,
    AlertCircle,
    Calendar,
    Layers,
    RefreshCw,
    RotateCcw,
    Trash,
    ArrowRightLeft
} from 'lucide-react';
import { statusLabels, statusColors, rowColors } from '@/lib/data';
import AppLayout from '../components/layout/AppLayout';
import WithdrawModal from '../components/WithdrawModal';
import EditBatchModal from '../components/EditBatchModal';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from '../hooks/use-toast';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';

type StatusType = 'safe' | 'warning' | 'danger' | 'expired';
type FilterStatus = 'all' | StatusType;

interface BatchWithProduct {
    id: string;
    batchNumber: string | null;
    quantity: number;
    expirationDate: string;
    arrivalDate: string | null;
    originStoreName: string | null;
    isExternal: boolean;
    productId: string;
    product: {
        id: string;
        ean: string;
        description: string;
        stockCurve: 'A' | 'B' | 'C';
    };
    daysRemaining: number;
    status: StatusType;
}

const statusFilters: { value: FilterStatus; label: string; color?: string }[] = [
    { value: 'all', label: 'Todos' },
    { value: 'safe', label: 'Verdes', color: 'bg-status-safe' },
    { value: 'warning', label: 'Amarelos', color: 'bg-status-warning' },
    { value: 'danger', label: 'Vermelhos', color: 'bg-status-danger' },
    { value: 'expired', label: 'Pretos', color: 'bg-status-expired' },
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
);

const OtherBranchesTable = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');
    const [batches, setBatches] = useState<BatchWithProduct[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedBatch, setSelectedBatch] = useState<BatchWithProduct | null>(null);
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Buscar lotes externos do backend
    const fetchBatches = async () => {
        setIsLoading(true);
        try {
            const url = activeFilter === 'all'
                ? '/batches?isExternal=true'
                : `/batches?isExternal=true&status=${activeFilter}`;

            const response = await httpClient.request<{ data: BatchWithProduct[] }>({
                method: 'GET',
                url
            });
            setBatches(response.data.data || []);
        } catch (error) {
            console.error('Erro ao buscar lotes externos:', error);
            setBatches([]);
            toast({
                title: "Erro ao carregar dados",
                description: "Não foi possível carregar os lotes de outras filiais.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleWithdraw = (batch: BatchWithProduct) => {
        setSelectedBatch(batch);
        setIsWithdrawModalOpen(true);
    };

    const handleEdit = (batch: BatchWithProduct) => {
        setSelectedBatch(batch);
        setIsEditModalOpen(true);
    };

    const handleConfirmWithdraw = async (data: any) => {
        try {
            await httpClient.request({
                method: 'POST',
                url: '/withdrawals',
                body: {
                    ...data,
                    withdrawnBy: 'Usuário Filial',
                },
            });
            toast({ title: 'Produto retirado com sucesso' });
            fetchBatches();
        } catch (error) {
            console.error('Erro ao retirar:', error);
            throw error;
        }
    };

    const handleConfirmEdit = async (data: any) => {
        try {
            await httpClient.request({
                method: 'PATCH',
                url: `/batches/${data.batchId}`,
                body: data,
            });
            toast({ title: 'Lote atualizado com sucesso' });
            fetchBatches();
        } catch (error) {
            console.error('Erro ao editar:', error);
            throw error;
        }
    };

    const handleDeleteClick = (batch: BatchWithProduct) => {
        setSelectedBatch(batch);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!selectedBatch) return;

        setIsDeleting(true);
        try {
            await httpClient.request({
                method: 'DELETE',
                url: `/batches/${selectedBatch.id}`,
            });

            toast({
                title: 'Lote excluído com sucesso',
                description: 'O registro foi removido permanentemente.',
            });

            setIsDeleteModalOpen(false);
            fetchBatches();
        } catch (error) {
            console.error('Erro ao excluir lote:', error);
            toast({
                title: 'Erro ao excluir',
                description: 'Não foi possível remover o lote. Tente novamente.',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    useEffect(() => {
        fetchBatches();
    }, [activeFilter]);

    const filteredBatches = useMemo(() => {
        if (!searchQuery) return batches;
        return batches.filter((batch) =>
            batch.product.ean.includes(searchQuery) ||
            batch.product.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [searchQuery, batches]);

    return (
        <AppLayout title="A vencer de outras Filiais">
            <div className="space-y-6 animate-fade-in">
                {/* Header Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <ArrowRightLeft className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold">Transferências Próximas ao Vencimento</h2>
                            <p className="text-sm text-muted-foreground">Controle de produtos recebidos de outras unidades</p>
                        </div>
                    </div>
                    <Link to="/outras-filiais/cadastro">
                        <Button className="bg-blue-600 hover:bg-blue-700 gap-2">
                            <Plus className="w-4 h-4" />
                            Nova Entrada Externa
                        </Button>
                    </Link>
                </div>

                {/* Filters and Search */}
                <Card className="border-0 shadow-sm bg-card/50 backdrop-blur-sm">
                    <CardHeader className="pb-3 border-b border-border/50">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="relative flex-1 max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Pesquisar por produto ou EAN..."
                                    className="pl-10 h-10 border-blue-50 focus-visible:ring-blue-500"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Filter className="w-4 h-4 text-muted-foreground mr-1" />
                                {statusFilters.map((filter) => (
                                    <Button
                                        key={filter.value}
                                        variant={activeFilter === filter.value ? 'default' : 'outline'}
                                        size="sm"
                                        className={`h-8 rounded-full text-xs font-medium transition-all ${activeFilter === filter.value && filter.color ? filter.color : ''
                                            }`}
                                        onClick={() => setActiveFilter(filter.value)}
                                    >
                                        {filter.label}
                                    </Button>
                                ))}
                                <div className="w-px h-6 bg-border mx-1" />
                                <Button variant="ghost" size="sm" onClick={fetchBatches} className="h-8 w-8 p-0">
                                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="p-0">
                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="hover:bg-transparent border-border/50">
                                        <TableHead className="w-[100px]">EAN</TableHead>
                                        <TableHead className="min-w-[200px]">Produto</TableHead>
                                        <TableHead>Setor</TableHead>
                                        <TableHead>Origem</TableHead>
                                        <TableHead>Chegada</TableHead>
                                        <TableHead>Vencimento</TableHead>
                                        <TableHead>Qtd</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading ? (
                                        Array.from({ length: 5 }).map((_, i) => (
                                            <TableRow key={i}>
                                                {Array.from({ length: 9 }).map((_, j) => (
                                                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded" /></TableCell>
                                                ))}
                                            </TableRow>
                                        ))
                                    ) : filteredBatches.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={9} className="h-40 text-center text-muted-foreground">
                                                Nenhum registro encontrado.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredBatches.map((batch) => (
                                            <TableRow key={batch.id} className={`${rowColors[batch.status]} transition-colors`}>
                                                <TableCell className="font-mono text-xs">{batch.product.ean}</TableCell>
                                                <TableCell>
                                                    <div className="font-medium text-sm">{batch.product.description}</div>
                                                    <div className="text-[10px] text-muted-foreground">Lote: {batch.batchNumber || 'N/A'}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="font-normal text-[10px]">
                                                        Curva {batch.product.stockCurve}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-xs font-medium text-blue-700">
                                                    {batch.originStoreName || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    {batch.arrivalDate ? format(parseISO(batch.arrivalDate), 'dd/MM/yy') : '-'}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm font-medium">{format(parseISO(batch.expirationDate), 'dd/MM/yyyy')}</div>
                                                    <div className="text-[10px] text-muted-foreground">{batch.daysRemaining} dias</div>
                                                </TableCell>
                                                <TableCell className="font-bold">{batch.quantity}</TableCell>
                                                <TableCell>
                                                    <Badge className={`${statusColors[batch.status]} border-0 text-[10px] h-5 px-2`}>
                                                        {statusLabels[batch.status]}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-white/20">
                                                                <MoreVertical className="w-4 h-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-48">
                                                            <DropdownMenuItem onClick={() => handleWithdraw(batch)}>
                                                                <RotateCcw className="w-4 h-4 mr-2" />
                                                                Retirar de Venda
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleEdit(batch)}>
                                                                <Pencil className="w-4 h-4 mr-2" />
                                                                Editar Registro
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                className="text-destructive focus:text-destructive cursor-pointer"
                                                                onClick={() => handleDeleteClick(batch)}
                                                            >
                                                                <Trash className="w-4 h-4 mr-2" />
                                                                Excluir Permanentemente
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden p-4 space-y-4">
                            {isLoading ? (
                                <div className="text-center py-12">
                                    <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-600" />
                                    <p className="text-muted-foreground">Carregando lotes externos...</p>
                                </div>
                            ) : filteredBatches.length === 0 ? (
                                <div className="py-12 text-center text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
                                    <ArrowRightLeft className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                    <p>Nenhum lote externo encontrado</p>
                                </div>
                            ) : (
                                filteredBatches.map((batch) => (
                                    <Card key={batch.id} className={`border-l-4 ${rowColors[batch.status].replace('bg-', 'border-l-') || 'border-l-blue-600'} overflow-hidden shadow-sm`}>
                                        <CardHeader className="pb-2 pt-4 px-4 flex flex-row items-start justify-between space-y-0">
                                            <div className="space-y-1 pr-2">
                                                <CardTitle className="text-base font-semibold leading-tight line-clamp-2">
                                                    {batch.product.description}
                                                </CardTitle>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span className="font-mono">{batch.product.ean}</span>
                                                    <span>•</span>
                                                    <span>Curva {batch.product.stockCurve}</span>
                                                </div>
                                            </div>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                                                        <MoreVertical className="w-4 h-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-48">
                                                    <DropdownMenuItem className="gap-2" onClick={() => handleEdit(batch)}>
                                                        <Pencil className="w-4 h-4" /> Editar
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleWithdraw(batch)}>
                                                        <RotateCcw className="w-4 h-4" /> Retirar da Venda
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDeleteClick(batch)}>
                                                        <Trash className="w-4 h-4" /> Excluir
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </CardHeader>
                                        <CardContent className="px-4 pb-4">
                                            <div className="grid grid-cols-2 gap-y-3 gap-x-4 mt-2">
                                                <div className="space-y-1">
                                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Origem</p>
                                                    <p className="text-xs font-medium text-blue-700 truncate">
                                                        {batch.originStoreName || 'N/A'}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Chegada</p>
                                                    <p className="text-xs font-medium">
                                                        {batch.arrivalDate ? format(parseISO(batch.arrivalDate), 'dd/MM/yy') : '-'}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Validade</p>
                                                    <p className="text-xs font-bold flex items-center gap-1.5">
                                                        <Calendar className="w-3 h-3 text-muted-foreground" />
                                                        {format(parseISO(batch.expirationDate), "dd/MM/yyyy")}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Qtd</p>
                                                    <p className="text-xs font-bold flex items-center gap-1.5">
                                                        <Layers className="w-3 h-3 text-muted-foreground" />
                                                        {batch.quantity} un
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-4 flex items-center justify-between">
                                                <Badge className={`${statusColors[batch.status]} border-0 text-[10px]`}>
                                                    {statusLabels[batch.status]}
                                                </Badge>
                                                <span className={`text-sm font-bold ${batch.status === 'safe' ? 'text-status-safe' :
                                                    batch.status === 'warning' ? 'text-status-warning' :
                                                        batch.status === 'danger' ? 'text-status-danger' :
                                                            'text-status-expired'
                                                    }`}>
                                                    {batch.daysRemaining} dias
                                                </span>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <WithdrawModal
                open={isWithdrawModalOpen}
                onClose={() => setIsWithdrawModalOpen(false)}
                batch={selectedBatch!}
                onConfirm={handleConfirmWithdraw}
            />

            <EditBatchModal
                open={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                batch={selectedBatch!}
                onConfirm={handleConfirmEdit}
            />

            {/* Delete Confirmation Dialog */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Excluir Lote Permanentemente</DialogTitle>
                        <DialogDescription>
                            Tem certeza que deseja excluir este lote permanentemente?
                            {selectedBatch && (
                                <div className="mt-2 text-sm font-medium text-foreground">
                                    {selectedBatch.product.description} - {selectedBatch.quantity} unidades
                                </div>
                            )}
                            <span className="block mt-2 text-destructive font-medium">
                                Esta ação não pode ser desfeita.
                            </span>
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
                            Cancelar
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDelete}
                            disabled={isDeleting}
                        >
                            {isDeleting ? 'Excluindo...' : 'Sim, Excluir'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
};

export default OtherBranchesTable;
