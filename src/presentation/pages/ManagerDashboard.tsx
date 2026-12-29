import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import {
  TrendingUp,
  TrendingDown,
  Package,
  DollarSign,
  Users,
  Trophy,
  Calendar,
  AlertCircle,
  Filter,
  ArrowRight,
  ShieldCheck,
  Activity
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import AppLayout from '../components/layout/AppLayout';
import { useCountUp, useCountUpCurrency } from '../hooks/useCountUp';
import InfoTooltip from '../components/InfoTooltip';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';

const ManagerDashboard = () => {
  const [curveFilter, setCurveFilter] = useState<'all' | 'A' | 'B' | 'C'>('all');
  const [curveStats, setCurveStats] = useState({ total: 0, byCurve: { A: 0, B: 0, C: 0 } });
  const [batchStats, setBatchStats] = useState({ total: 0, byStatus: { safe: 0, warning: 0, danger: 0, expired: 0 } });
  const [trendData, setTrendData] = useState<{ month: string; vencimentos: number }[]>([]);
  const [staffRanking, setStaffRanking] = useState<{ rank: number; userId: string; name: string; batchesCreated: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // HTTP Client com autenticação JWT
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
  );

  // Buscar estatísticas do backend
  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        // Buscar todas as estatísticas em paralelo
        const [curveRes, batchesRes, rankingRes, trendRes] = await Promise.all([
          httpClient.request<{ total: number; byCurve: { A: number; B: number; C: number } }>({ method: 'GET', url: '/batches/stats-by-curve' }),
          httpClient.request<{ total: number; byStatus: { safe: number; warning: number; danger: number; expired: number } }>({ method: 'GET', url: '/batches/stats' }),
          httpClient.request<{ success: boolean; data: { rank: number; userId: string; name: string; batchesCreated: number }[] }>({ method: 'GET', url: '/batches/staff-ranking' }),
          httpClient.request<{ success: boolean; data: { month: string; vencimentos: number }[] }>({ method: 'GET', url: '/batches/trend' }),
        ]);

        const curveData = curveRes.data;
        const batchesData = batchesRes.data;

        setCurveStats({
          total: curveData?.total ?? 0,
          byCurve: {
            A: curveData?.byCurve?.A ?? 0,
            B: curveData?.byCurve?.B ?? 0,
            C: curveData?.byCurve?.C ?? 0,
          },
        });
        setBatchStats({
          total: batchesData?.total ?? 0,
          byStatus: {
            safe: batchesData?.byStatus?.safe ?? 0,
            warning: batchesData?.byStatus?.warning ?? 0,
            danger: batchesData?.byStatus?.danger ?? 0,
            expired: batchesData?.byStatus?.expired ?? 0,
          },
        });
        setStaffRanking(rankingRes.data?.data ?? []);
        setTrendData(trendRes.data?.data ?? []);
      } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  const totalProducts = curveStats?.total ?? 0;

  // Perda estimada: produtos em risco (vencidos + próximos de vencer)
  const batchesAtRisk = (batchStats?.byStatus?.expired ?? 0) + (batchStats?.byStatus?.danger ?? 0) + (batchStats?.byStatus?.warning ?? 0);
  const estimatedLosses = batchesAtRisk * 50; // Estimativa: R$50 por lote em risco
  const expiredThisMonth = batchStats?.byStatus?.expired ?? 0;
  const totalBatches = batchStats?.total ?? 0;
  const topEmployee = staffRanking[0] ?? { name: 'N/A', batchesCreated: 0 };

  // Count-up animations (só anima quando não está loading)
  const animatedTotalProducts = useCountUp({ end: isLoading ? 0 : totalProducts, duration: 1500 });
  const animatedLosses = useCountUpCurrency(isLoading ? 0 : estimatedLosses, 1500);
  const animatedExpired = useCountUp({ end: isLoading ? 0 : expiredThisMonth, duration: 1200 });
  const animatedBatchesCreated = useCountUp({ end: isLoading ? 0 : topEmployee.batchesCreated, duration: 1200 });

  const kpiCards = [
    {
      title: 'Total de Produtos',
      value: animatedTotalProducts,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      trend: '+12%',
      trendUp: true,
      tooltip: 'Quantidade total de produtos cadastrados no sistema. Inclui produtos de todas as curvas ABC.',
    },
    {
      title: 'Perdas Estimadas',
      value: animatedLosses,
      icon: DollarSign,
      color: 'text-status-danger',
      bgColor: 'bg-status-danger/10',
      trend: '-8%',
      trendUp: false,
      tooltip: `Valor estimado em risco (${batchesAtRisk} lotes vencidos ou próximos de vencer). Aja agora para evitar perdas financeiras.`,
    },
    {
      title: 'Vencidos no Mês',
      value: animatedExpired,
      icon: AlertCircle,
      color: 'text-status-expired',
      bgColor: 'bg-status-expired/10',
      trend: '+3',
      trendUp: true,
      tooltip: 'Quantidade de lotes que venceram no período selecionado. Produtos da Curva A merecem atenção especial.',
    },
    {
      title: 'Destaque da Equipe',
      value: topEmployee.name.split(' ')[0],
      subValue: `${animatedBatchesCreated} lotes cadastrados`,
      icon: Trophy,
      color: 'text-status-warning',
      bgColor: 'bg-status-warning/10',
      tooltip: 'Colaborador com mais conferências de validade realizadas na semana. Incentiva a equipe a manter o controle em dia.',
    },
  ];

  // Dados reais de lotes para o gráfico
  const statusData = [
    { name: 'Verde', value: batchStats?.byStatus?.safe ?? 0, color: 'hsl(147, 56%, 58%)' },
    { name: 'Amarelo', value: batchStats?.byStatus?.warning ?? 0, color: 'hsl(44, 92%, 63%)' },
    { name: 'Vermelho', value: batchStats?.byStatus?.danger ?? 0, color: 'hsl(0, 76%, 61%)' },
    { name: 'Preto', value: batchStats?.byStatus?.expired ?? 0, color: 'hsl(0, 0%, 12%)' },
  ];

  return (
    <AppLayout title="Dashboard Gerencial">
      <div className="space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 animate-fade-up">
          <Select defaultValue="all" disabled>
            <SelectTrigger className="w-[180px] bg-card opacity-50 cursor-not-allowed">
              <SelectValue placeholder="Selecione a loja" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as lojas</SelectItem>
              <SelectItem value="1">Loja Centro</SelectItem>
              <SelectItem value="2">Loja Norte</SelectItem>
              <SelectItem value="3">Loja Sul</SelectItem>
            </SelectContent>
          </Select>

          <Select defaultValue="all" disabled>
            <SelectTrigger className="w-[180px] bg-card opacity-50 cursor-not-allowed">
              <SelectValue placeholder="Funcionário" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {staffRanking.map(emp => (
                <SelectItem key={emp.userId} value={emp.userId}>{emp.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select defaultValue="month" disabled>
            <SelectTrigger className="w-[180px] bg-card opacity-50 cursor-not-allowed">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Última semana</SelectItem>
              <SelectItem value="month">Último mês</SelectItem>
              <SelectItem value="quarter">Último trimestre</SelectItem>
              <SelectItem value="year">Último ano</SelectItem>
            </SelectContent>
          </Select>

          <Select value={curveFilter} onValueChange={(v) => setCurveFilter(v as 'all' | 'A' | 'B' | 'C')}>
            <SelectTrigger className="w-[180px] bg-card">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Curva ABC" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as Curvas</SelectItem>
              <SelectItem value="A">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-status-safe" />
                  Curva A ({curveStats?.byCurve?.A ?? 0})
                </span>
              </SelectItem>
              <SelectItem value="B">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-status-warning" />
                  Curva B ({curveStats?.byCurve?.B ?? 0})
                </span>
              </SelectItem>
              <SelectItem value="C">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-status-danger" />
                  Curva C ({curveStats?.byCurve?.C ?? 0})
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up stagger-1">
          {isLoading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="border overflow-hidden animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-12 w-12 bg-muted rounded-xl animate-shimmer" />
                      <div className="h-6 w-16 bg-muted rounded-full animate-shimmer" />
                    </div>
                    <div className="h-8 w-24 bg-muted rounded animate-shimmer" />
                    <div className="h-4 w-32 bg-muted rounded animate-shimmer" />
                  </CardContent>
                </Card>
              ))}
            </>
          ) : (
            kpiCards.map((kpi, index) => (
              <Card key={kpi.title} className="border-0 shadow-card hover:shadow-card-hover transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2.5 rounded-xl ${kpi.bgColor}`}>
                      <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
                    </div>
                    {kpi.trend && (
                      <Badge
                        variant="secondary"
                        className={`
                        text-xs font-medium
                        ${kpi.trendUp ? 'bg-status-safe/10 text-status-safe' : 'bg-status-danger/10 text-status-danger'}
                      `}
                      >
                        {kpi.trendUp ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                        {kpi.trend}
                      </Badge>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
                  {kpi.subValue && (
                    <p className="text-xs text-muted-foreground mt-0.5">{kpi.subValue}</p>
                  )}
                  <div className="flex items-center gap-1 mt-1">
                    <p className="text-sm text-muted-foreground">{kpi.title}</p>
                    {kpi.tooltip && <InfoTooltip content={kpi.tooltip} />}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Curva ABC Card */}
        <Card className="border-0 shadow-card animate-fade-up stagger-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Filter className="w-5 h-5 text-primary" />
              Lotes por Curva ABC
              {curveFilter !== 'all' && (
                <Badge variant="secondary" className="ml-2">
                  Filtrado: Curva {curveFilter}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className={`p-4 rounded-xl text-center transition-all cursor-pointer ${curveFilter === 'A' ? 'ring-2 ring-curve-a' : ''} bg-curve-a/10 hover:bg-curve-a/20`}
                onClick={() => setCurveFilter(curveFilter === 'A' ? 'all' : 'A')}>
                <p className="text-3xl font-bold text-curve-a">{curveStats?.byCurve?.A ?? 0}</p>
                <p className="text-sm font-medium text-foreground mt-1">Curva A</p>
                <p className="text-xs text-muted-foreground">Alta rotatividade</p>
              </div>
              <div className={`p-4 rounded-xl text-center transition-all cursor-pointer ${curveFilter === 'B' ? 'ring-2 ring-curve-b' : ''} bg-curve-b/10 hover:bg-curve-b/20`}
                onClick={() => setCurveFilter(curveFilter === 'B' ? 'all' : 'B')}>
                <p className="text-3xl font-bold text-curve-b">{curveStats?.byCurve?.B ?? 0}</p>
                <p className="text-sm font-medium text-foreground mt-1">Curva B</p>
                <p className="text-xs text-muted-foreground">Média rotatividade</p>
              </div>
              <div className={`p-4 rounded-xl text-center transition-all cursor-pointer ${curveFilter === 'C' ? 'ring-2 ring-curve-c' : ''} bg-curve-c/10 hover:bg-curve-c/20`}
                onClick={() => setCurveFilter(curveFilter === 'C' ? 'all' : 'C')}>
                <p className="text-3xl font-bold text-curve-c">{curveStats?.byCurve?.C ?? 0}</p>
                <p className="text-sm font-medium text-foreground mt-1">Curva C</p>
                <p className="text-xs text-muted-foreground">Baixa rotatividade</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Package className="w-4 h-4" />
              Total: <span className="font-semibold text-foreground">{(curveStats?.total ?? 0).toLocaleString('pt-BR')}</span> lotes cadastrados
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trend Chart */}
          <Card className="lg:col-span-2 border-0 shadow-card animate-fade-up stagger-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Tendência de Vencimentos
                <InfoTooltip content="Evolução mensal do número de lotes que venceram. Use para identificar padrões sazonais e planejar compras." />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="vencimentos"
                    stroke="hsl(0, 76%, 61%)"
                    strokeWidth={3}
                    dot={{ fill: 'hsl(0, 76%, 61%)', strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card className="border-0 shadow-card animate-fade-up stagger-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                Por Status
                <InfoTooltip content="Quantidade de lotes em cada categoria de validade. Foque em reduzir 'Retirar' e 'Vencidos' através de ações preventivas." />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={statusData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    width={60}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Team Ranking */}
        <Card className="border-0 shadow-card animate-fade-up stagger-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Ranking da Equipe
              <InfoTooltip content="Funcionários ordenados por produtividade semanal (lotes conferidos). Use para reconhecer desempenho e identificar necessidade de treinamento." />
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8 text-muted-foreground">Carregando...</div>
            ) : staffRanking.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum funcionário cadastrou lotes ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {staffRanking.map((employee) => (
                  <div
                    key={employee.userId}
                    className="flex items-center gap-4 p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                      ${employee.rank === 1 ? 'bg-status-warning text-foreground' : 'bg-muted-foreground/20 text-muted-foreground'}
                    `}>
                      {employee.rank}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{employee.name}</p>
                      <p className="text-sm text-muted-foreground">Colaborador</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-foreground">{employee.batchesCreated}</p>
                      <p className="text-xs text-muted-foreground">lotes cadastrados</p>
                    </div>
                    <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${Math.min((employee.batchesCreated / (staffRanking[0]?.batchesCreated || 1)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default ManagerDashboard;
