import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/shared/ui/table';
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
import {
    AlertCircle,
    Package,
    RotateCcw,
    Trash2,
    RefreshCw,
    Calendar,
    MoreVertical,
    FileDown,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import AppLayout from '../components/layout/AppLayout';
import ReturnModal from '../components/ReturnModal';
import { format } from 'date-fns';
import { toast } from '../hooks/use-toast';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';

interface Withdrawal {
    id: string;
    withdrawnQuantity: number;
    withdrawnDate: string;
    withdrawnBy: string;
    reason: string;
    returnedDate?: string;
    returnedQuantity?: number;
    returnedBy?: string;
    returnReason?: string;
    status: 'withdrawn' | 'returned' | 'discarded';
    batch: {
        id: string;
        quantity: number;
        expirationDate: string;
        product: {
            ean: string;
            name: string;
        };
    };
}

interface Stats {
    total: number;
    byStatus: {
        withdrawn: number;
        returned: number;
        discarded: number;
    };
    totalQuantityWithdrawn: number;
    totalQuantityReturned: number;
    estimatedLoss: number;
}

const reasonLabels: Record<string, string> = {
    expiring: 'Próximo do vencimento',
    expired: 'Vencido',
    damaged: 'Danificado',
    recall: 'Recall',
    other: 'Outro',
};

const statusColors: Record<string, string> = {
    withdrawn: 'bg-status-danger text-status-danger border-status-danger',
    returned: 'bg-status-safe text-status-safe border-status-safe',
    discarded: 'bg-muted text-muted-foreground border-muted-foreground',
};

const statusLabels: Record<string, string> = {
    withdrawn: 'Retirado',
    returned: 'Retornado',
    discarded: 'Descartado',
};

export default function WithdrawnProducts() {
    const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [periodFilter, setPeriodFilter] = useState<string>('month');
    const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [isDiscarding, setIsDiscarding] = useState(false);

    // HTTP Client com autenticação JWT
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
    const httpClient = new AuthenticatedHttpClient(
        new FetchHttpClient(API_BASE_URL),
        () => localStorage.getItem('datacheck_token')
    );

    const fetchWithdrawals = async () => {
        setIsLoading(true);
        try {
            // Calcular datas baseado no período
            const endDate = new Date();
            const startDate = new Date();

            switch (periodFilter) {
                case 'week':
                    startDate.setDate(endDate.getDate() - 7);
                    break;
                case 'month':
                    startDate.setMonth(endDate.getMonth() - 1);
                    break;
                case 'quarter':
                    startDate.setMonth(endDate.getMonth() - 3);
                    break;
                case 'year':
                    startDate.setFullYear(endDate.getFullYear() - 1);
                    break;
            }

            // Garantir que registros do dia atual sejam incluídos
            endDate.setHours(23, 59, 59, 999);

            const params = new URLSearchParams();
            if (statusFilter !== 'all') params.append('status', statusFilter);
            params.append('startDate', startDate.toISOString().split('T')[0]);
            params.append('endDate', endDate.toISOString().split('T')[0]);

            const response = await httpClient.request<{ data: Withdrawal[] }>({
                method: 'GET',
                url: `/withdrawals?${params.toString()}`
            });

            setWithdrawals(response.data.data || []);

            // Buscar estatísticas
            const statsResponse = await httpClient.request<{ data: Stats }>({
                method: 'GET',
                url: `/withdrawals/stats?startDate=${startDate.toISOString().split('T')[0]}&endDate=${endDate.toISOString().split('T')[0]}`
            });
            setStats(statsResponse.data.data);
        } catch (error) {
            console.error('Erro ao buscar retiradas:', error);
            setWithdrawals([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleReturn = (withdrawal: Withdrawal) => {
        setSelectedWithdrawal(withdrawal);
        setIsReturnModalOpen(true);
    };

    const handleConfirmReturn = async (data: {
        withdrawalId: string;
        returnedQuantity: number;
        returnedDate: string;
        returnReason?: string;
    }) => {
        try {
            await httpClient.request({
                method: 'PATCH',
                url: `/withdrawals/${data.withdrawalId}/return`,
                body: {
                    returnedDate: data.returnedDate,
                    returnedQuantity: data.returnedQuantity,
                    returnedBy: 'Usuário Atual',
                    returnReason: data.returnReason,
                },
            });

            toast({
                title: 'Produto retornado com sucesso',
                description: `${data.returnedQuantity} unidades retornadas à área de vendas`,
            });

            // Recarregar lista
            fetchWithdrawals();
        } catch (error) {
            console.error('Erro ao retornar produto:', error);
            throw error;
        }
    };

    const handleDiscard = (withdrawal: Withdrawal) => {
        setSelectedWithdrawal(withdrawal);
        setIsDiscardModalOpen(true);
    };

    const handleConfirmDiscard = async () => {
        if (!selectedWithdrawal) return;

        setIsDiscarding(true);
        try {
            await httpClient.request({
                method: 'PATCH',
                url: `/withdrawals/${selectedWithdrawal.id}/discard`,
            });

            toast({
                title: 'Produto descartado',
                description: 'O registro foi marcado como descartado com sucesso.',
            });

            setIsDiscardModalOpen(false);
            fetchWithdrawals();
        } catch (error) {
            console.error('Erro ao descartar produto:', error);
            toast({
                title: 'Erro ao descartar',
                description: 'Não foi possível completar a operação.',
                variant: 'destructive',
            });
        } finally {
            setIsDiscarding(false);
        }
    };

    const generatePDF = () => {
        const doc = new jsPDF();

        // Cabeçalho
        doc.setFontSize(18);
        doc.text('DataCheck - Relatório de Produtos Retirados', 14, 20);
        doc.setFontSize(10);
        doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 28);

        // Estatísticas
        if (stats) {
            doc.setFontSize(12);
            doc.text('Estatísticas', 14, 38);
            doc.setFontSize(10);
            doc.text(`Total de Retiradas: ${stats.total}`, 14, 45);
            doc.text(`Retirados: ${stats.byStatus.withdrawn}`, 14, 51);
            doc.text(`Retornados: ${stats.byStatus.returned}`, 14, 57);
            doc.text(`Descartados: ${stats.byStatus.discarded}`, 14, 63);
            doc.text(`Quantidade Total Retirada: ${stats.totalQuantityWithdrawn}`, 14, 69);
            doc.text(`Quantidade Total Retornada: ${stats.totalQuantityReturned}`, 14, 75);
            doc.text(`Perda Estimada: R$ ${stats.estimatedLoss.toLocaleString('pt-BR')}`, 14, 81);
        }

        let yPos = 95;

        // Produtos Retirados
        const withdrawn = withdrawals.filter(w => w.status === 'withdrawn');
        if (withdrawn.length > 0) {
            doc.setFontSize(12);
            doc.text('Produtos Retirados', 14, yPos);
            autoTable(doc, {
                startY: yPos + 5,
                head: [['EAN', 'Descrição', 'Qtd', 'Data', 'Motivo']],
                body: withdrawn.map(w => [
                    w.batch.product.ean,
                    w.batch.product.name.substring(0, 30),
                    w.withdrawnQuantity,
                    format(new Date(w.withdrawnDate), 'dd/MM/yyyy'),
                    reasonLabels[w.reason]
                ]),
                theme: 'grid',
                headStyles: { fillColor: [220, 38, 38] },
            });
            yPos = (doc as any).lastAutoTable.finalY + 10;
        }

        // Produtos Retornados ⭐ NOVO
        const returned = withdrawals.filter(w => w.status === 'returned');
        if (returned.length > 0) {
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }
            doc.setFontSize(12);
            doc.text('✅ Produtos Retornados à Venda', 14, yPos);
            autoTable(doc, {
                startY: yPos + 5,
                head: [['EAN', 'Descrição', 'Qtd Ret.', 'Data Retirada', 'Data Retorno', 'Dias Fora']],
                body: returned.map(w => {
                    const daysOut = Math.ceil(
                        (new Date(w.returnedDate!).getTime() - new Date(w.withdrawnDate).getTime())
                        / (1000 * 60 * 60 * 24)
                    );
                    return [
                        w.batch.product.ean,
                        w.batch.product.name.substring(0, 25),
                        w.returnedQuantity || 0,
                        format(new Date(w.withdrawnDate), 'dd/MM/yyyy'),
                        format(new Date(w.returnedDate!), 'dd/MM/yyyy'),
                        daysOut
                    ];
                }),
                theme: 'grid',
                headStyles: { fillColor: [59, 130, 246] }, // Azul para destacar
            });
            yPos = (doc as any).lastAutoTable.finalY + 10;
        }

        // Produtos Descartados
        const discarded = withdrawals.filter(w => w.status === 'discarded');
        if (discarded.length > 0) {
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }
            doc.setFontSize(12);
            doc.text('Produtos Descartados', 14, yPos);
            autoTable(doc, {
                startY: yPos + 5,
                head: [['EAN', 'Descrição', 'Qtd', 'Data', 'Motivo']],
                body: discarded.map(w => [
                    w.batch.product.ean,
                    w.batch.product.name.substring(0, 30),
                    w.withdrawnQuantity,
                    format(new Date(w.withdrawnDate), 'dd/MM/yyyy'),
                    reasonLabels[w.reason]
                ]),
                theme: 'grid',
                headStyles: { fillColor: [107, 114, 128] },
            });
        }

        doc.save(`relatorio-retiradas-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    };

    useEffect(() => {
        fetchWithdrawals();
    }, [statusFilter, periodFilter]);

    return (
        <AppLayout title="Produtos Retirados">
            <div className="space-y-6">
                {/* Filtros */}
                <div className="flex flex-wrap gap-3">
                    <Select value={periodFilter} onValueChange={setPeriodFilter}>
                        <SelectTrigger className="w-[180px]">
                            <Calendar className="w-4 h-4 mr-2" />
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="week">Última semana</SelectItem>
                            <SelectItem value="month">Último mês</SelectItem>
                            <SelectItem value="quarter">Último trimestre</SelectItem>
                            <SelectItem value="year">Último ano</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos os status</SelectItem>
                            <SelectItem value="withdrawn">Retirados</SelectItem>
                            <SelectItem value="returned">Retornados</SelectItem>
                            <SelectItem value="discarded">Descartados</SelectItem>
                        </SelectContent>
                    </Select>

                    <Button variant="outline" onClick={fetchWithdrawals}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Atualizar
                    </Button>

                    <Button onClick={generatePDF} className="gap-2">
                        <FileDown className="w-4 h-4" />
                        Gerar PDF
                    </Button>
                </div>

                {/* Cards de Resumo */}
                {stats && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <Card className="border-0 shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground mb-1">Total</p>
                                        <p className="text-3xl font-bold">{stats.total}</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-primary/10">
                                        <Package className="w-6 h-6 text-primary" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-0 shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground mb-1">Retornados</p>
                                        <p className="text-3xl font-bold">{stats.byStatus.returned}</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-status-safe/10">
                                        <RotateCcw className="w-6 h-6 text-status-safe" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-0 shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground mb-1">Descartados</p>
                                        <p className="text-3xl font-bold">{stats.byStatus.discarded}</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-muted/30">
                                        <Trash2 className="w-6 h-6 text-muted-foreground" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-0 shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-muted-foreground mb-1">Perda Estimada</p>
                                        <p className="text-2xl font-bold">R$ {stats.estimatedLoss.toLocaleString('pt-BR')}</p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-status-danger/10">
                                        <AlertCircle className="w-6 h-6 text-status-danger" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Tabela */}
                <Card className="border-0 shadow-card">
                    <CardHeader>
                        <CardTitle>Histórico de Retiradas</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="hidden md:block overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Produto</TableHead>
                                        <TableHead className="text-center">Qtd Retirada</TableHead>
                                        <TableHead>Data Retirada</TableHead>
                                        <TableHead>Retirado Por</TableHead>
                                        <TableHead>Motivo</TableHead>
                                        <TableHead className="text-center">Status</TableHead>
                                        <TableHead className="text-right">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {isLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-12">
                                                <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-primary" />
                                                <p className="text-muted-foreground">Carregando...</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : withdrawals.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-12">
                                                <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                                                <p className="text-muted-foreground">Nenhum produto retirado no período</p>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        withdrawals.map((withdrawal) => (
                                            <TableRow key={withdrawal.id}>
                                                <TableCell>
                                                    <div>
                                                        <p className="font-medium">{withdrawal.batch.product.name}</p>
                                                        <p className="text-xs text-muted-foreground">EAN: {withdrawal.batch.product.ean}</p>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center font-medium">
                                                    {withdrawal.withdrawnQuantity}
                                                </TableCell>
                                                <TableCell>
                                                    {format(new Date(withdrawal.withdrawnDate), 'dd/MM/yyyy')}
                                                </TableCell>
                                                <TableCell>{withdrawal.withdrawnBy}</TableCell>
                                                <TableCell>
                                                    <span className="text-sm">{reasonLabels[withdrawal.reason] || withdrawal.reason}</span>
                                                    {withdrawal.status === 'returned' && withdrawal.returnReason && (
                                                        <p className="text-[10px] text-status-safe font-medium mt-1">
                                                            Motivo retorno: {withdrawal.returnReason}
                                                        </p>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge
                                                        variant="outline"
                                                        className={`${statusColors[withdrawal.status]} border font-medium text-xs`}
                                                    >
                                                        {statusLabels[withdrawal.status]}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {withdrawal.status === 'withdrawn' && (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                                                    <MoreVertical className="w-4 h-4" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-48">
                                                                <DropdownMenuItem
                                                                    className="gap-2 cursor-pointer text-status-safe focus:text-status-safe"
                                                                    onClick={() => handleReturn(withdrawal)}
                                                                >
                                                                    <RotateCcw className="w-4 h-4" />
                                                                    Retornar à Venda
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem
                                                                    className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                                                                    onClick={() => handleDiscard(withdrawal)}
                                                                >
                                                                    <Trash2 className="w-4 h-4" />
                                                                    Excluir (Descartar)
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-4">
                            {isLoading ? (
                                <div className="text-center py-12">
                                    <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-primary" />
                                    <p className="text-muted-foreground">Carregando...</p>
                                </div>
                            ) : withdrawals.length === 0 ? (
                                <div className="py-12 text-center text-muted-foreground">
                                    <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                    <p>Nenhum produto retirado no período</p>
                                </div>
                            ) : (
                                withdrawals.map((withdrawal) => (
                                    <Card key={withdrawal.id} className={`border-l-4 ${statusColors[withdrawal.status].replace('bg-', 'border-l-').split(' ')[0]} overflow-hidden`}>
                                        <CardHeader className="pb-2 pt-4 px-4 flex flex-row items-start justify-between space-y-0">
                                            <div className="space-y-1 pr-2">
                                                <CardTitle className="text-base font-semibold leading-tight line-clamp-2">
                                                    {withdrawal.batch.product.name}
                                                </CardTitle>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span className="font-mono">{withdrawal.batch.product.ean}</span>
                                                </div>
                                            </div>
                                            {withdrawal.status === 'withdrawn' && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                                                            <MoreVertical className="w-4 h-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-48">
                                                        <DropdownMenuItem
                                                            className="gap-2 cursor-pointer text-status-safe"
                                                            onClick={() => handleReturn(withdrawal)}
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                            Retornar à Venda
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem
                                                            className="gap-2 cursor-pointer text-status-danger"
                                                            onClick={() => handleDiscard(withdrawal)}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                            Excluir (Descartar)
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </CardHeader>
                                        <CardContent className="px-4 pb-4">
                                            <div className="grid grid-cols-2 gap-4 mt-2">
                                                <div className="space-y-1">
                                                    <p className="text-xs text-muted-foreground">Data Retirada</p>
                                                    <p className="text-sm font-semibold flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                                                        {format(new Date(withdrawal.withdrawnDate), 'dd/MM/yyyy')}
                                                    </p>
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-xs text-muted-foreground">Qtd Retirada</p>
                                                    <p className="text-sm font-semibold flex items-center gap-1.5">
                                                        <Package className="w-3.5 h-3.5 text-muted-foreground" />
                                                        {withdrawal.withdrawnQuantity} un
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-3 text-sm">
                                                <span className="text-muted-foreground">Motivo: </span>
                                                <span className="font-medium">{reasonLabels[withdrawal.reason] || withdrawal.reason}</span>
                                            </div>

                                            <div className="mt-4 flex items-center justify-between">
                                                <Badge className={`${statusColors[withdrawal.status]} border-0 font-medium`}>
                                                    {statusLabels[withdrawal.status]}
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    Por: {withdrawal.withdrawnBy}
                                                </span>
                                            </div>

                                            {withdrawal.status === 'returned' && (
                                                <div className="mt-3 pt-3 border-t border-border bg-status-safe/5 -mx-4 px-4 py-2 mb-[-1rem]">
                                                    <p className="text-xs font-semibold text-status-safe flex items-center gap-1">
                                                        <RotateCcw className="w-3 h-3" />
                                                        Retornado: {withdrawal.returnedQuantity} un
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">
                                                        Em {format(new Date(withdrawal.returnedDate!), 'dd/MM/yyyy')}
                                                    </p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <ReturnModal
                open={isReturnModalOpen}
                onClose={() => setIsReturnModalOpen(false)}
                withdrawal={selectedWithdrawal}
                onConfirm={handleConfirmReturn}
            />

            {/* Modal de Confirmação de Exclusão */}
            <Dialog open={isDiscardModalOpen} onOpenChange={setIsDiscardModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirmar Exclusão</DialogTitle>
                        <DialogDescription>
                            Tem certeza que deseja excluir o registro de retirada deste produto?
                            Esta ação marcará o produto como "Descartado" no histórico.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <p className="font-medium text-sm">{selectedWithdrawal?.batch.product.name}</p>
                        <p className="text-xs text-muted-foreground mt-1">Quantidade: {selectedWithdrawal?.withdrawnQuantity} unidades</p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDiscardModalOpen(false)} disabled={isDiscarding}>
                            Cancelar
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDiscard}
                            disabled={isDiscarding}
                        >
                            {isDiscarding ? 'Excluindo...' : 'Sim, Excluir'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
