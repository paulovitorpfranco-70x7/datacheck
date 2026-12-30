import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import {
  TrendingUp,
  Package,
  DollarSign,
  Users,
  Trophy,
  AlertCircle,
  Filter,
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
} from 'recharts';
import AppLayout from '../components/layout/AppLayout';
import { useCountUp, useCountUpCurrency } from '../hooks/useCountUp';
import InfoTooltip from '../components/InfoTooltip';
import { api } from '@/infrastructure/http/api';

const ManagerDashboard = () => {
  const [curveStats, setCurveStats] = useState({ total: 0, byCurve: { A: 0, B: 0, C: 0 } });
  const [batchStats, setBatchStats] = useState({ total: 0, valueAtRisk: 0, byStatus: { safe: 0, warning: 0, danger: 0, expired: 0 } });
  const [trendData, setTrendData] = useState<{ month: string; vencimentos: number }[]>([]);
  const [staffRanking, setStaffRanking] = useState<{ rank: number; userId: string; name: string; batchesCreated: number }[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Buscar estatísticas do backend
  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        // Buscar todas as estatísticas em paralelo
        const [curveRes, batchesRes, rankingRes, trendRes] = await Promise.all([
          api.request<{ total: number; byCurve: { A: number; B: number; C: number } }>({ method: 'GET', url: '/batches/stats-by-curve' }),
          api.request<{ total: number; valueAtRisk: number; byStatus: { safe: number; warning: number; danger: number; expired: number } }>({ method: 'GET', url: '/batches/stats' }),
          api.request<{ success: boolean; data: { rank: number; userId: string; name: string; batchesCreated: number }[] }>({ method: 'GET', url: '/batches/staff-ranking' }),
          api.request<{ success: boolean; data: { month: string; vencimentos: number }[] }>({ method: 'GET', url: '/batches/trend' }),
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
          valueAtRisk: batchesData?.valueAtRisk ?? 0,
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

  const totalBatches = curveStats?.total ?? 0;

  const batchesAtRisk = (batchStats?.byStatus?.expired ?? 0) + (batchStats?.byStatus?.danger ?? 0) + (batchStats?.byStatus?.warning ?? 0);
  const expiredBatches = batchStats?.byStatus?.expired ?? 0;
  const topEmployee = staffRanking[0] ?? { name: 'N/A', batchesCreated: 0 };

  // Count-up animations (só anima quando não está loading)
  const animatedTotalBatches = useCountUp({ end: isLoading ? 0 : totalBatches, duration: 1500 });
  const animatedLosses = useCountUpCurrency(isLoading ? 0 : batchStats.valueAtRisk, 1500);
  const animatedExpired = useCountUp({ end: isLoading ? 0 : expiredBatches, duration: 1200 });
  const animatedBatchesCreated = useCountUp({ end: isLoading ? 0 : topEmployee.batchesCreated, duration: 1200 });

  const kpiCards = [
    {
      title: 'Total de Lotes',
      value: animatedTotalBatches,
      icon: Package,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      tooltip: 'Lotes com saldo, de todas as curvas ABC.',
    },
    {
      title: 'Valor em Risco',
      value: animatedLosses,
      icon: DollarSign,
      color: 'text-status-danger',
      bgColor: 'bg-status-danger/10',
      tooltip: `Quantidade vezes custo médio dos ${batchesAtRisk} lotes vencidos ou que vencem em até 90 dias.`,
    },
    {
      title: 'Lotes Vencidos',
      value: animatedExpired,
      icon: AlertCircle,
      color: 'text-status-expired',
      bgColor: 'bg-status-expired/10',
      tooltip: 'Lotes com saldo cuja validade já passou.',
    },
    {
      title: 'Destaque da Equipe',
      value: topEmployee.name.split(' ')[0],
      subValue: `${animatedBatchesCreated} lotes cadastrados`,
      icon: Trophy,
      color: 'text-status-warning',
      bgColor: 'bg-status-warning/10',
      tooltip: 'Quem mais cadastrou lotes até hoje.',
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
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl text-center bg-curve-a/10">
                <p className="text-3xl font-bold text-curve-a">{curveStats?.byCurve?.A ?? 0}</p>
                <p className="text-sm font-medium text-foreground mt-1">Curva A</p>
                <p className="text-xs text-muted-foreground">Alta rotatividade</p>
              </div>
              <div className="p-4 rounded-xl text-center bg-curve-b/10">
                <p className="text-3xl font-bold text-curve-b">{curveStats?.byCurve?.B ?? 0}</p>
                <p className="text-sm font-medium text-foreground mt-1">Curva B</p>
                <p className="text-xs text-muted-foreground">Média rotatividade</p>
              </div>
              <div className="p-4 rounded-xl text-center bg-curve-c/10">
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
                    allowDecimals={false}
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
                  <XAxis type="number" allowDecimals={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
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
              <InfoTooltip content="Pessoas ordenadas pelo total de lotes cadastrados." />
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
