import { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card';
import { Package, Eye, EyeOff, Loader2, CheckCircle2, Clock, ShieldCheck, TrendingDown, Smartphone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '@/lib/utils';
import { DemoProfiles } from '@/demo/DemoProfiles';
import { isDemo } from '@/infrastructure/http/api';
import { errorMessage } from '@/infrastructure/http/HttpError';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const from = (location.state as { from?: Location } | null)?.from?.pathname || '/dashboard';

  const appUrl = useMemo(() => {
    return new URL(import.meta.env.BASE_URL, window.location.origin).href;
  }, []);

  const qrCodeUrl = useMemo(() => {
    const encoded = encodeURIComponent(appUrl);
    return `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encoded}&bgcolor=ffffff&color=1a1a1a&margin=8`;
  }, [appUrl]);

  const enter = async (identifier: string, password: string) => {
    setError('');
    setIsLoading(true);

    try {
      await login(identifier.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível entrar. Tente novamente.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    enter(identifier, password);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Background with abstract chart */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/10 via-background to-status-warning/10 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center p-12">
          <div className="w-full max-w-lg">
            {/* Abstract expiration chart */}
            <svg viewBox="0 0 400 300" className="w-full h-auto opacity-60">
              {/* Grid lines */}
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={`h-${i}`}
                  x1="40"
                  y1={50 + i * 50}
                  x2="380"
                  y2={50 + i * 50}
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />
              ))}
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <line
                  key={`v-${i}`}
                  x1={40 + i * 56}
                  y1="50"
                  x2={40 + i * 56}
                  y2="250"
                  stroke="currentColor"
                  strokeOpacity="0.1"
                  strokeWidth="1"
                />
              ))}

              {/* Trend line - expiration curve */}
              <defs>
                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="hsl(147, 56%, 58%)" />
                  <stop offset="40%" stopColor="hsl(44, 92%, 63%)" />
                  <stop offset="70%" stopColor="hsl(0, 76%, 61%)" />
                  <stop offset="100%" stopColor="hsl(0, 0%, 12%)" />
                </linearGradient>
                <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="hsl(147, 56%, 58%)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="hsl(0, 76%, 61%)" stopOpacity="0.05" />
                </linearGradient>
              </defs>

              {/* Area under curve */}
              <path
                d="M40,80 Q120,85 180,120 T280,180 T360,240 L360,250 L40,250 Z"
                fill="url(#areaGradient)"
                className="animate-fade-in"
              />

              {/* Main line */}
              <path
                d="M40,80 Q120,85 180,120 T280,180 T360,240"
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth="3"
                strokeLinecap="round"
                className="animate-fade-in"
              />

              {/* Data points */}
              <circle cx="40" cy="80" r="6" fill="hsl(147, 56%, 58%)" className="animate-scale-in" />
              <circle cx="120" cy="90" r="6" fill="hsl(147, 56%, 58%)" className="animate-scale-in stagger-1" />
              <circle cx="180" cy="120" r="6" fill="hsl(44, 92%, 63%)" className="animate-scale-in stagger-2" />
              <circle cx="240" cy="150" r="6" fill="hsl(44, 92%, 63%)" className="animate-scale-in stagger-3" />
              <circle cx="300" cy="200" r="6" fill="hsl(0, 76%, 61%)" className="animate-scale-in stagger-4" />
              <circle cx="360" cy="240" r="5" fill="hsl(0, 0%, 12%)" className="animate-scale-in stagger-4" />

              {/* Labels */}
              <text x="200" y="280" textAnchor="middle" className="fill-muted-foreground text-xs">
                Tempo até vencimento →
              </text>
            </svg>

            <div className="mt-8 text-center">
              <h2 className="text-2xl font-semibold text-foreground mb-2">
                Controle de Validades Inteligente
              </h2>
              <p className="text-muted-foreground">
                Gerencie o estoque da sua farmácia com precisão e evite perdas.
              </p>
            </div>
          </div>
        </div>

        {/* Floating icons */}
        <div className="absolute top-10 left-10 p-4 bg-card/80 backdrop-blur rounded-xl shadow-card animate-fade-up">
          <ShieldCheck className="w-8 h-8 text-status-safe" />
        </div>
        <div className="absolute bottom-10 left-10 p-4 bg-card/80 backdrop-blur rounded-xl shadow-card animate-fade-up stagger-2">
          <TrendingDown className="w-8 h-8 text-status-danger" />
        </div>
        <div className="absolute top-10 right-10 p-4 bg-card/80 backdrop-blur rounded-xl shadow-card animate-fade-up stagger-3">
          <Package className="w-8 h-8 text-status-warning" />
        </div>
      </div>

      {/* Right side - Login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md animate-fade-up">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
                <Package className="w-7 h-7 text-primary-foreground" />
              </div>
              <span className="text-2xl font-bold text-foreground">DataCheck</span>
            </div>
            <p className="text-muted-foreground text-sm">
              Sistema de Controle de Validades para Farmácias
            </p>
          </div>

          {isDemo && <DemoProfiles disabled={isLoading} onSelect={(matricula) => enter(matricula, 'demo')} />}

          <Card className="border-0 shadow-card">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-xl font-semibold">Entrar</CardTitle>
              <CardDescription>
                Acesse sua conta para gerenciar o estoque
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="identifier">Matrícula ou CPF</Label>
                  <Input
                    id="identifier"
                    type="text"
                    placeholder="Digite sua matrícula ou CPF"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="h-11"
                    required
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 pr-10"
                      required
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      disabled={isLoading}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 text-base font-medium inline-flex items-center justify-center whitespace-nowrap rounded-md ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    'Entrar'
                  )}
                </button>
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Problemas para acessar? Fale com o gestor da loja.
          </p>

          {/* QR Code - Desktop only */}
          <div className="hidden lg:flex items-center justify-center mt-6 animate-fade-in">
            <div className="flex items-center gap-4 px-5 py-4 bg-muted/30 border border-border/50 rounded-xl">
              <img
                src={qrCodeUrl}
                alt="QR Code para abrir no celular"
                width={80}
                height={80}
                className="rounded-lg"
                loading="lazy"
              />
              <div className="text-left">
                <div className="flex items-center gap-1.5 text-sm font-medium text-foreground mb-1">
                  <Smartphone className="w-4 h-4 text-primary" />
                  Abrir no celular
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-[180px]">
                  Escaneie o QR code para acessar o sistema pelo celular
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
