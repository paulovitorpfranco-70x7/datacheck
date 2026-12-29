import { Info } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/shared/ui/tooltip';

interface InfoTooltipProps {
    content: string;
}

const InfoTooltip = ({ content }: InfoTooltipProps) => {
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <button
                        type="button"
                        className="inline-flex items-center justify-center rounded-full p-1 hover:bg-muted transition-colors"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Info className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
                    </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                    <p className="text-sm">{content}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};

export default InfoTooltip;
