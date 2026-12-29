import { CheckCircle2, XCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

/**
 * Premium Empty State Component
 * Usage:
 * <EmptyState
 *   icon={<Package className="w-12 h-12" />}
 *   title="Nenhum lote encontrado"
 *   description="Comece adicionando o primeiro lote."
 *   action={<Button>Cadastrar</Button>}
 * />
 */
export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div className={cn('py-16 text-center animate-fade-in', className)}>
            <div className="max-w-sm mx-auto">
                {icon && (
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-muted/50 flex items-center justify-center text-muted-foreground/50">
                        {icon}
                    </div>
                )}
                <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
                {description && (
                    <p className="text-sm text-muted-foreground mb-6">{description}</p>
                )}
                {action && <div className="flex justify-center">{action}</div>}
            </div>
        </div>
    );
}

interface SuccessStateProps {
    title?: string;
    message: string;
    className?: string;
}

/**
 * Success State with animated checkmark
 */
export function SuccessState({
    title = 'Sucesso!',
    message,
    className,
}: SuccessStateProps) {
    return (
        <div className={cn('py-12 text-center animate-scale-in', className)}>
            <div className="max-w-md mx-auto">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-status-safe/10 flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-status-safe animate-scale-in" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground">{message}</p>
            </div>
        </div>
    );
}

interface ErrorStateProps {
    title?: string;
    message: string;
    action?: React.ReactNode;
    type?: 'error' | 'warning' | 'info';
    className?: string;
}

/**
 * Error State with illustration and action
 */
export function ErrorState({
    title,
    message,
    action,
    type = 'error',
    className,
}: ErrorStateProps) {
    const icons = {
        error: <XCircle className="w-10 h-10 text-destructive" />,
        warning: <AlertCircle className="w-10 h-10 text-status-warning" />,
        info: <Info className="w-10 h-10 text-primary" />,
    };

    const bgColors = {
        error: 'bg-destructive/10',
        warning: 'bg-status-warning/10',
        info: 'bg-primary/10',
    };

    const defaultTitles = {
        error: 'Algo deu errado',
        warning: 'Atenção necessária',
        info: 'Informação',
    };

    return (
        <div className={cn('py-12 text-center animate-fade-in', className)}>
            <div className="max-w-md mx-auto">
                <div
                    className={cn(
                        'w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center',
                        bgColors[type]
                    )}
                >
                    {icons[type]}
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">
                    {title || defaultTitles[type]}
                </h3>
                <p className="text-sm text-muted-foreground mb-6">{message}</p>
                {action && <div className="flex justify-center">{action}</div>}
            </div>
        </div>
    );
}
