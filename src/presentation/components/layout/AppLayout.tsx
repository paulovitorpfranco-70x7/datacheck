import { ReactNode, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import {
  Package,
  LayoutDashboard,
  Table2,
  PlusCircle,
  LogOut,
  ChevronRight,
  BarChart3,
  AlertCircle,
  Users,
  Upload,
  Menu,
  Building2,
  ArrowLeft,
  ArrowRightLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationBell } from '../notification/NotificationBell';
import { MobileNavBar } from '../navigation/MobileNavBar';
import { ThemeToggle } from '../ThemeToggle';

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  backTo?: string;
}

const AppLayout = ({ children, title, showBack, backTo }: AppLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isManager } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Dashboard Gerencial', href: '/gerente', icon: BarChart3, managerOnly: true },
    { name: 'Controle de Validades', href: '/controle', icon: Table2 },
    { name: 'A vencer de outras Filiais', href: '/outras-filiais', icon: ArrowRightLeft, highlight: true },
    { name: 'Produtos Retirados', href: '/retirados', icon: AlertCircle },
    { name: 'Registro de Validades', href: '/cadastro', icon: PlusCircle },
    { name: 'Importar Produtos', href: '/importar', icon: Upload, managerOnly: true },
    { name: 'Gerenciar Usuários', href: '/usuarios', icon: Users, managerOnly: true },
    { name: 'Lojas', href: '/lojas', icon: Building2, managerOnly: true },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredNavigation = navigation.filter(
    item => !item.managerOnly || isManager()
  );

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col transition-transform duration-300 ease-in-out overflow-y-auto",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      )}>
        {/* Logo */}
        <div className="p-6 border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <Link to="/dashboard" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-primary/40 transition-shadow duration-300">
              <Package className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/80 group-hover:from-primary group-hover:to-green-600 transition-all duration-300">DataCheck</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {filteredNavigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all relative",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : item.highlight
                      ? "text-blue-600 hover:bg-blue-50"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <item.icon className={cn("w-5 h-5", item.highlight && !isActive && "text-blue-600")} />
                {item.name}
                {item.highlight && !isActive && (
                  <span className="absolute left-1.5 w-1 h-3 bg-blue-600 rounded-full" />
                )}
                {isActive && <ChevronRight className="w-4 h-4 ml-auto" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-4 border-t border-border space-y-1 mb-20 md:mb-0">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all w-full"
          >
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 md:ml-64 transition-[margin] duration-300 ease-in-out w-full">
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 md:px-8 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              className="p-2 -ml-2 rounded-lg hover:bg-muted md:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-lg md:text-xl font-semibold text-foreground truncate max-w-[200px] md:max-w-none">{title}</h1>
          </div>

          <div className="flex items-center gap-4">
            {showBack && (
              <Button
                variant="ghost"
                size="sm"
                className="hidden md:flex items-center gap-2 text-muted-foreground hover:text-foreground"
                onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            )}

            {/* User info */}
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <NotificationBell />

              <div className="flex items-center gap-3 pl-3 border-l border-border/50">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-foreground">{user?.name || 'Usuário'}</p>
                  <p className="text-xs text-muted-foreground">{user?.roleLabel || 'Colaborador'}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-semibold text-primary">
                    {user?.name ? getInitials(user.name) : 'U'}
                  </span>
                </div>

                {/* Botão de Sair no Header para Acessibilidade */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-destructive transition-colors ml-1"
                  title="Sair do sistema"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="p-4 md:p-8 pb-24 md:pb-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileNavBar />
    </div>
  );
};

export default AppLayout;
