import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import {
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Package,
  CalendarDays,
  RefreshCw,
  Filter
} from 'lucide-react';
import { statusLabels, statusColors } from '@/lib/data';
import AppLayout from '../components/layout/AppLayout';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';

type StatusType = 'safe' | 'warning' | 'danger' | 'expired';

interface BatchWithProduct {
  id: string;
  quantity: number;
  expirationDate: string;
  product: {
    ean: string;
    description: string;
  };
  daysRemaining: number;
  status: StatusType;
}

interface BatchStats {
  total: number;
  byStatus: {
    safe: number;
    warning: number;
    danger: number;
    expired: number;
  };
}

const EmployeeDashboard = () => {
  const [urgentBatches, setUrgentBatches] = useState<BatchWithProduct[]>([]);
  const [stats, setStats] = useState<BatchStats>({ total: 0, byStatus: { safe: 0, warning: 0, danger: 0, expired: 0 } });
  const [curveStats, setCurveStats] = useState({ total: 0, byCurve: { A: 0, B: 0, C: 0 } });
  const [isLoading, setIsLoading] = useState(true);

  // HTTP Client com autenticação JWT
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
  );

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [urgentRes, statsRes, curveRes] = await Promise.all([
        httpClient.request<{ batches: BatchWithProduct[] }>({ method: 'GET', url: '/batches/urgent' }),
        httpClient.request<BatchStats>({ method: 'GET', url: '/batches/stats' }),
        httpClient.request<{ total: number; byCurve: { A: number; B: number; C: number } }>({ method: 'GET', url: '/batches/stats-by-curve' }),
      ]);

      const urgentData = urgentRes.data;
      const statsData = statsRes.data;
      const curveData = curveRes.data;

      setUrgentBatches(urgentData.batches || []);
      setStats({
        total: statsData?.total ?? 0,
        byStatus: {
          safe: statsData?.byStatus?.safe ?? 0,
          warning: statsData?.byStatus?.warning ?? 0,
          danger: statsData?.byStatus?.danger ?? 0,
          expired: statsData?.byStatus?.expired ?? 0,
        },
      });
      setCurveStats(curveData);
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const statusCards = [
    {
      title: 'Dentro do prazo',
      count: stats?.byStatus?.safe ?? 0,
      color: 'bg-status-safe',
      textColor: 'text-status-safe',
    },
    {
      title: 'Atenção',
      count: stats?.byStatus?.warning ?? 0,
      color: 'bg-status-warning',
      textColor: 'text-status-warning',
    },
    {
      title: 'Retirar',
      count: stats?.byStatus?.danger ?? 0,
      color: 'bg-status-danger',
      textColor: 'text-status-danger',
    },
    {
      title: 'Vencidos',
      count: stats?.byStatus?.expired ?? 0,
      color: 'bg-status-expired',
      textColor: 'text-status-expired',
    },
  ];

  // Valores seguros para curveStats
  const safeCurveStats = {
    total: curveStats?.total ?? 0,
    byCurve: {
      A: curveStats?.byCurve?.A ?? 0,
      B: curveStats?.byCurve?.B ?? 0,
      C: curveStats?.byCurve?.C ?? 0,
    },
  };

  console.log('[DIAG] stats at render', stats);
  console.log('[DIAG] curveStats at render', curveStats);

  return (
    <AppLayout title="Meu Dashboard">
      <div className="space-y-6">
        {/* Curva ABC Card */}
        <Card className="border-0 shadow-card animate-fade-up stagger-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Filter className="w-5 h-5 text-primary" />
                Lotes por Curva ABC
              </CardTitle>
              <button onClick={fetchData} disabled={isLoading}>
                <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl text-center bg-curve-a/10 hover:bg-curve-a/20 transition-colors">
                  <p className="text-3xl font-bold text-curve-a">{safeCurveStats.byCurve.A}</p>
                  <p className="text-sm font-medium text-foreground mt-1">Curva A</p>
                  <p className="text-xs text-muted-foreground">Alta rotatividade</p>
                </div>
                <div className="p-4 rounded-xl text-center bg-curve-b/10 hover:bg-curve-b/20 transition-colors">
                  <p className="text-3xl font-bold text-curve-b">{safeCurveStats.byCurve.B}</p>
                  <p className="text-sm font-medium text-foreground mt-1">Curva B</p>
                  <p className="text-xs text-muted-foreground">Média rotatividade</p>
                </div>
                <div className="p-4 rounded-xl text-center bg-curve-c/10 hover:bg-curve-c/20 transition-colors">
                  <p className="text-3xl font-bold text-curve-c">{safeCurveStats.byCurve.C}</p>
                  <p className="text-sm font-medium text-foreground mt-1">Curva C</p>
                  <p className="text-xs text-muted-foreground">Baixa rotatividade</p>
                </div>
              </div>
            )}
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Package className="w-4 h-4" />
              Total: <span className="font-semibold text-foreground">{safeCurveStats.total}</span> lotes cadastrados
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card className="border-0 shadow-card animate-fade-up stagger-2">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Lotes por Status
              </CardTitle>
              <button onClick={fetchData} disabled={isLoading}>
                <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {statusCards.map((status) => (
                  <div
                    key={status.title}
                    className="p-4 rounded-xl bg-muted/50 text-center hover:bg-muted transition-colors"
                  >
                    <div className={`w-3 h-3 rounded-full ${status.color} mx-auto mb-3`} />
                    <p className={`text-3xl font-bold ${status.textColor}`}>{status.count}</p>
                    <p className="text-sm text-muted-foreground mt-1">{status.title}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Urgent Products */}
        <Card className="border-0 shadow-card animate-fade-up stagger-3">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-status-danger" />
                Lotes Urgentes
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {urgentBatches.length} lotes
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <RefreshCw className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : urgentBatches.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-status-safe" />
                <p>Nenhum lote urgente! 🎉</p>
                <p className="text-sm">Todos os produtos estão dentro do prazo.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {urgentBatches.map((batch, index) => (
                  <div
                    key={batch.id}
                    className={`
                      flex items-center justify-between p-4 rounded-xl transition-all
                      ${batch.status === 'expired' ? 'bg-status-expired/10' : ''}
                      ${batch.status === 'danger' ? 'bg-status-danger/10' : ''}
                      ${batch.status === 'warning' ? 'bg-status-warning/10' : ''}
                      ${batch.status === 'safe' ? 'bg-status-safe/10' : ''}
                    `}
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`
                        w-10 h-10 rounded-lg flex items-center justify-center
                        ${batch.status === 'expired' ? 'bg-status-expired text-white' : ''}
                        ${batch.status === 'danger' ? 'bg-status-danger text-white' : ''}
                        ${batch.status === 'warning' ? 'bg-status-warning text-foreground' : ''}
                        ${batch.status === 'safe' ? 'bg-status-safe text-white' : ''}
                      `}>
                        <Package className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{batch.product.description}</p>
                        <p className="text-sm text-muted-foreground">
                          Vence em {format(new Date(batch.expirationDate), "dd 'de' MMMM", { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`
                        text-2xl font-bold
                        ${batch.status === 'expired' ? 'text-status-expired' : ''}
                        ${batch.status === 'danger' ? 'text-status-danger' : ''}
                        ${batch.status === 'warning' ? 'text-status-warning' : ''}
                        ${batch.status === 'safe' ? 'text-status-safe' : ''}
                      `}>
                        {batch.daysRemaining}
                      </p>
                      <p className="text-xs text-muted-foreground">dias</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Floating Action Button - Registrar Lote */}
        <button
          onClick={() => window.location.href = '/cadastro'}
          className="fixed bottom-32 md:bottom-6 right-6 w-14 h-14 bg-primary hover:bg-primary/90 text-primary-foreground rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center group z-[60]"
          aria-label="Registrar novo lote"
        >
          <Package className="w-6 h-6" />
          <span className="absolute right-16 bg-foreground text-background px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Registrar Lote
          </span>
        </button>
      </div>
    </AppLayout>
  );
};

export default EmployeeDashboard;
