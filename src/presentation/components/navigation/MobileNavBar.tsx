import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, Bell, Table2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
    { name: 'Início', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Controle', href: '/controle', icon: Table2 },
    { name: 'Registrar', href: '/cadastro', icon: PlusCircle },
    { name: 'Alertas', href: '/retirados', icon: Bell },
];

export function MobileNavBar() {
    const location = useLocation();
    const { isAuthenticated } = useAuth();

    if (!isAuthenticated) return null;

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border md:hidden safe-area-pb">
            <div className="flex items-center justify-around h-16">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.href;
                    return (
                        <Link
                            key={item.name}
                            to={item.href}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors",
                                isActive
                                    ? "text-primary"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <item.icon className={cn("w-5 h-5", isActive && "scale-110")} />
                            <span className={cn(
                                "text-[10px] font-medium",
                                isActive && "font-semibold"
                            )}>
                                {item.name}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
