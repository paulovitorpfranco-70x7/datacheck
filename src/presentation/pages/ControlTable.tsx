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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/ui/tooltip';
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
  Package,
  Calendar,
  Hash,
  Layers,
  RefreshCw,
  RotateCcw,
  Trash,
} from 'lucide-react';
import { statusLabels, statusColors, rowColors } from '@/lib/data';
import AppLayout from '../components/layout/AppLayout';
import WithdrawModal from '../components/WithdrawModal';
import ExportButtons from '../components/ExportButtons';
import EditBatchModal from '../components/EditBatchModal';
import { format } from 'date-fns';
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
  productId: string;
  product: {
    id: string;
    ean: string;
    description: string;
    averageCost: string;
    stockCurve: 'A' | 'B' | 'C';
    unitsPerPackage?: number | null;
  };
  daysRemaining: number;
  status: StatusType;
  lastReturnDate?: string | null;
  quantityAtRisk?: boolean;
}

const statusFilters: { value: FilterStatus; label: string; color?: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'safe', label: 'Verdes', color: 'bg-status-safe' },
  { value: 'warning', label: 'Amarelos', color: 'bg-status-warning' },
  { value: 'danger', label: 'Vermelhos', color: 'bg-status-danger' },
  { value: 'expired', label: 'Pretos', color: 'bg-status-expired' },
];

const ControlTable = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');
  const [batches, setBatches] = useState<BatchWithProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBatch, setSelectedBatch] = useState<BatchWithProduct | null>(null);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // HTTP Client com autenticação JWT
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
  );

  // Buscar lotes do backend
  const fetchBatches = async () => {
    setIsLoading(true);
    try {
      const url = activeFilter === 'all'
        ? '/batches?isExternal=false'
        : `/batches?isExternal=false&status=${activeFilter}`;

      const response = await httpClient.request<{ data: BatchWithProduct[]; batches?: BatchWithProduct[] }>({
        method: 'GET',
        url
      });
      // Suporta tanto o novo formato (data) quanto o antigo (batches) para resiliência
      setBatches(response.data.data || response.data.batches || []);
    } catch (error) {
      console.error('Erro ao buscar lotes:', error);
      setBatches([]);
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

  const handleConfirmWithdraw = async (data: {
    batchId: string;
    withdrawnQuantity: number;
    withdrawnDate: string;
    reason: string;
  }) => {
    try {
      await httpClient.request({
        method: 'POST',
        url: '/withdrawals',
        body: {
          ...data,
          withdrawnBy: 'Usuário Atual', // TODO: pegar do contexto de autenticação
        },
      });

      toast({
        title: 'Produto retirado com sucesso',
        description: `${data.withdrawnQuantity} unidades removidas da área de vendas`,
      });

      // Recarregar lista
      fetchBatches();
    } catch (error) {
      console.error('Erro ao retirar produto:', error);
      throw error;
    }
  };

  const handleConfirmEdit = async (data: {
    batchId: string;
    quantity: number;
    expirationDate: string;
    batchNumber?: string;
  }) => {
    try {
      await httpClient.request({
        method: 'PATCH',
        url: `/batches/${data.batchId}`,
        body: {
          quantity: data.quantity,
          expirationDate: data.expirationDate,
          batchNumber: data.batchNumber,
        },
      });

      toast({
        title: 'Lote atualizado com sucesso',
        description: 'As alterações foram salvas',
      });

      // Recarregar lista
      fetchBatches();
    } catch (error) {
      console.error('Erro ao editar lote:', error);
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

    return batches.filter((batch) => {
      const matchesSearch =
        batch.product.ean.toLowerCase().includes(searchQuery.toLowerCase()) ||
        batch.product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [searchQuery, batches]);

  const statusCounts = useMemo(() => {
    return {
      all: batches.length,
      safe: batches.filter(b => b.status === 'safe').length,
      warning: batches.filter(b => b.status === 'warning').length,
      danger: batches.filter(b => b.status === 'danger').length,
      expired: batches.filter(b => b.status === 'expired').length,
    };
  }, [batches]);

  return (
    <AppLayout title="Controle de Validades">
      <div className="space-y-6 animate-fade-up">
        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          {/* Search */}
          <div className="relative flex-1 max-w-md group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder="Buscar por EAN ou nome do produto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 bg-muted/30 border-border hover:border-primary/50 focus:border-primary transition-all"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 items-center">
            <ExportButtons data={filteredBatches} filename={`relatorio-validade-${format(new Date(), 'yyyy-MM-dd')}`} />
            <div className="h-6 w-px bg-border/50 mx-1" />
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 hover-lift"
              onClick={fetchBatches}
              disabled={isLoading}
              title="Atualizar lista"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Link to="/cadastro">
              <Button className="h-10 gap-2 bg-gradient-to-r from-primary to-green-600 hover:shadow-lg hover:shadow-primary/25 transition-all">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Novo Lote</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter Chips (Premium) */}
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`
                inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all duration-300
                ${activeFilter === filter.value
                  ? 'bg-foreground text-background shadow-lg scale-105 border-2 border-foreground'
                  : 'bg-card text-foreground hover:bg-muted hover:scale-[1.02] border border-border/50 hover:border-primary/30'
                }
              `}
            >
              {filter.color && (
                <span className={`w-2.5 h-2.5 rounded-full ${filter.color} ${activeFilter === filter.value ? 'animate-pulse' : ''}`} />
              )}
              {filter.label}
              <span className={`
                text-xs px-2 py-0.5 rounded-full font-bold
                ${activeFilter === filter.value ? 'bg-background/20 text-background' : 'bg-muted text-muted-foreground'}
              `}>
                {statusCounts[filter.value]}
              </span>
            </button>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-card rounded-xl border border-border/60 overflow-hidden shadow-card hover:shadow-lg transition-shadow">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 backdrop-blur-md bg-muted/80 border-b border-border/50">
                <TableRow className="hover:bg-muted/80">
                  <TableHead className="text-xs font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-primary" />
                      EAN
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-primary" />
                      Produto
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-center">
                    <div className="flex items-center gap-1.5 justify-center">
                      <Layers className="w-3.5 h-3.5 text-primary" />
                      Qtd
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      Validade
                    </div>
                  </TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-center">Dias</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-center">Curva</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <>
                    {[...Array(5)].map((_, i) => (
                      <TableRow key={i} className="animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
                        <TableCell><div className="h-4 w-24 bg-muted rounded animate-shimmer" /></TableCell>
                        <TableCell><div className="h-4 w-48 bg-muted rounded animate-shimmer" /></TableCell>
                        <TableCell><div className="h-4 w-12 bg-muted rounded animate-shimmer mx-auto" /></TableCell>
                        <TableCell><div className="h-4 w-20 bg-muted rounded animate-shimmer" /></TableCell>
                        <TableCell><div className="h-4 w-12 bg-muted rounded animate-shimmer mx-auto" /></TableCell>
                        <TableCell><div className="h-6 w-12 bg-muted rounded-full animate-shimmer mx-auto" /></TableCell>
                        <TableCell><div className="h-6 w-16 bg-muted rounded-full animate-shimmer" /></TableCell>
                        <TableCell><div className="h-8 w-8 bg-muted rounded animate-shimmer ml-auto" /></TableCell>
                      </TableRow>
                    ))}
                  </>
                ) : (
                  filteredBatches.map((batch, index) => (
                    <TableRow
                      key={batch.id}
                      className={`
                        ${rowColors[batch.status]} 
                        transition-all duration-200 animate-fade-in
                        hover:shadow-sm hover:-translate-y-[1px]
                        border-l-2 border-transparent
                        hover:border-l-primary
                        group
                      `}
                      style={{ animationDelay: `${index * 0.02}s` }}
                    >
                      <TableCell className="font-mono text-xs">{batch.product.ean}</TableCell>
                      <TableCell className="text-xs font-medium max-w-[200px]">
                        <div className="flex items-center gap-2">
                          <span className="truncate">{batch.product.description}</span>
                          {batch.lastReturnDate && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <RotateCcw className="w-4 h-4 text-blue-500 flex-shrink-0 cursor-help animate-pulse" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs font-medium">
                                    ✅ Retornou à venda em {format(new Date(batch.lastReturnDate), "dd/MM/yyyy", { locale: ptBR })}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-xs font-semibold">
                        <div className="flex items-center justify-center gap-1.5">
                          {batch.quantity}
                          {batch.quantityAtRisk && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs font-medium">
                                    ⚠️ Atenção: Embalagem grande
                                  </p>
                                  {batch.product.unitsPerPackage ? (
                                    <>
                                      <p className="text-xs text-muted-foreground mt-1">
                                        {batch.quantity} × {batch.product.unitsPerPackage} = {batch.quantity * batch.product.unitsPerPackage} unidades
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Dias restantes: {batch.daysRemaining}
                                      </p>
                                    </>
                                  ) : (
                                    <>
                                      <p className="text-xs text-muted-foreground mt-1">
                                        Produto com muitas unidades por embalagem
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Pode vencer antes do consumo total
                                      </p>
                                    </>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {format(new Date(batch.expirationDate), "dd MMM yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`
                          text-xs font-bold
                          ${batch.status === 'safe' ? 'text-status-safe' : ''}
                          ${batch.status === 'warning' ? 'text-status-warning' : ''}
                          ${batch.status === 'danger' ? 'text-status-danger' : ''}
                          ${batch.status === 'expired' ? 'text-status-expired' : ''}
                        `}>
                          {batch.daysRemaining}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={`
                            text-xs font-semibold border
                            ${batch.product.stockCurve === 'A' ? 'border-curve-a text-curve-a bg-curve-a/10' : ''}
                            ${batch.product.stockCurve === 'B' ? 'border-curve-b text-curve-b bg-curve-b/10' : ''}
                            ${batch.product.stockCurve === 'C' ? 'border-curve-c text-curve-c bg-curve-c/10' : ''}
                          `}
                        >
                          {batch.product.stockCurve}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`${statusColors[batch.status]} border-0 font-medium text-xs`}>
                          {statusLabels[batch.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              className="gap-2 cursor-pointer"
                              onClick={() => handleEdit(batch)}
                            >
                              <Pencil className="w-4 h-4" />
                              Editar Lote
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                              onClick={() => handleWithdraw(batch)}
                            >
                              <AlertCircle className="w-4 h-4" />
                              Retirar da Venda
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                              onClick={() => handleDeleteClick(batch)}
                            >
                              <Trash className="w-4 h-4" />
                              Excluir Lote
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

          {!isLoading && filteredBatches.length === 0 && (
            <div className="py-16 text-center animate-fade-in">
              <div className="max-w-sm mx-auto">
                <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-muted/50 flex items-center justify-center">
                  <Package className="w-10 h-10 text-muted-foreground/50" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Nenhum lote cadastrado</h3>
                <p className="text-sm text-muted-foreground mb-6">Comece adicionando o primeiro lote de produtos ao sistema.</p>
                <Link to="/cadastro" className="inline-block">
                  <Button className="gap-2 bg-gradient-to-r from-primary to-green-600 hover:shadow-lg transition-all">
                    <Plus className="w-4 h-4" />
                    Cadastrar Primeiro Lote
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {isLoading ? (
            <div className="text-center py-12">
              <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-primary" />
              <p className="text-muted-foreground">Carregando lotes...</p>
            </div>
          ) : filteredBatches.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground bg-card rounded-xl border border-border">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum lote encontrado</p>
              <Link to="/cadastro" className="inline-block mt-4">
                <Button variant="outline" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Cadastrar Primeiro Lote
                </Button>
              </Link>
            </div>
          ) : (
            filteredBatches.map((batch) => (
              <Card key={batch.id} className={`border-l-4 ${rowColors[batch.status].replace('bg-', 'border-l-') || 'border-l-primary'} overflow-hidden`}>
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
                        <AlertCircle className="w-4 h-4" /> Retirar
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDeleteClick(batch)}>
                        <Trash className="w-4 h-4" /> Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Validade</p>
                      <p className="text-sm font-semibold flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        {format(new Date(batch.expirationDate), "dd/MM/yyyy")}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Quantidade</p>
                      <p className="text-sm font-semibold flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-muted-foreground" />
                        {batch.quantity} un
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <Badge className={`${statusColors[batch.status]} border-0`}>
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
                  {batch.lastReturnDate && (
                    <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-xs text-blue-600 bg-blue-50/50 -mx-4 px-4 py-2 mb-[-1rem]">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retornou em {format(new Date(batch.lastReturnDate), "dd/MM/yyyy")}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Pagination info */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <p>Mostrando {filteredBatches.length} lotes</p>
        </div>
      </div >
      <WithdrawModal
        open={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        batch={selectedBatch}
        onConfirm={handleConfirmWithdraw}
      />
      <EditBatchModal
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        batch={selectedBatch}
        onConfirm={handleConfirmEdit}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Lote</DialogTitle>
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
    </AppLayout >
  );
};

export default ControlTable;
