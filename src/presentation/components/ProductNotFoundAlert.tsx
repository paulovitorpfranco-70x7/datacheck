
import { Button } from '@/shared/ui/button';
import { AlertCircle, Plus } from 'lucide-react';

interface ProductNotFoundAlertProps {
    onRegisterClick: () => void;
}

export const ProductNotFoundAlert = ({ onRegisterClick }: ProductNotFoundAlertProps) => {
    return (
        <div className="p-4 rounded-xl bg-status-danger/10 border border-status-danger/20 animate-scale-in">
            <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-status-danger mt-0.5" />
                <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Produto não cadastrado</p>
                    <p className="text-xs text-muted-foreground mt-1">
                        Este produto não está no sistema. Cadastre agora para continuar.
                    </p>
                    <Button
                        type="button"
                        size="sm"
                        className="mt-3 gap-2"
                        onClick={onRegisterClick}
                    >
                        <Plus className="w-4 h-4" />
                        Cadastrar Produto
                    </Button>
                </div>
            </div>
        </div>
    );
};
