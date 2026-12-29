import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/shared/ui/button';
import { X } from 'lucide-react';

interface BarcodeScannerProps {
    onScanSuccess: (decodedText: string) => void;
    onScanFailure?: (message: string) => void;
    onClose: () => void;
}

const SCANNER_REGION_ID = 'html5qr-code-full-region';
const SCANNER_CONFIG = (viewfinderWidth: number, viewfinderHeight: number) => {
    const minEdgePercentage = 0.7; // 70%
    const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight);
    const qrboxSize = Math.floor(minEdgeSize * minEdgePercentage);
    return {
        fps: 10,
        qrbox: { width: qrboxSize, height: qrboxSize },
        aspectRatio: 1.0,
        disableFlip: false,
    };
};
const SCANNER_STATE_SCANNING = 2;

function useBarcodeScanner(onScanSuccess: (code: string) => void, onScanFailure?: (message: string) => void) {
    const [error, setError] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const scannerRef = useRef<Html5Qrcode | null>(null);
    const stateRef = useRef({ isStarted: false, isMounted: true, hasScanned: false });

    const stopScanner = useCallback(async () => {
        const { isStarted } = stateRef.current;
        if (!scannerRef.current || !isStarted) return;

        stateRef.current.isStarted = false;

        try {
            const scanner = scannerRef.current;
            if (scanner.getState() === SCANNER_STATE_SCANNING) {
                await scanner.stop();
            }
            scanner.clear();
        } catch {
            // Silently handle cleanup errors
        } finally {
            scannerRef.current = null;
        }
    }, []);

    const handleScanSuccess = useCallback(async (decodedText: string) => {
        if (stateRef.current.hasScanned || !stateRef.current.isMounted) return;
        stateRef.current.hasScanned = true;

        setIsProcessing(true);
        await stopScanner();

        if (stateRef.current.isMounted) {
            setTimeout(() => onScanSuccess(decodedText), 50);
        }
    }, [stopScanner, onScanSuccess]);

    const handleScanFailure = useCallback((errorMessage: string) => {
        if (!errorMessage.includes('No MultiFormat Readers') && onScanFailure) {
            onScanFailure(errorMessage);
        }
    }, [onScanFailure]);

    useEffect(() => {
        stateRef.current = { isStarted: false, isMounted: true, hasScanned: false };

        const startScanner = async () => {
            if (stateRef.current.isStarted || !stateRef.current.isMounted) return;

            try {
                await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
                if (!stateRef.current.isMounted) return;

                const scanner = new Html5Qrcode(SCANNER_REGION_ID);
                scannerRef.current = scanner;

                await scanner.start(
                    { facingMode: "environment" },
                    SCANNER_CONFIG(window.innerWidth, window.innerHeight),
                    handleScanSuccess,
                    handleScanFailure
                );
                stateRef.current.isStarted = true;
            } catch {
                if (stateRef.current.isMounted) {
                    setError("Erro ao acessar câmera. Verifique permissões.");
                }
            }
        };

        const timer = setTimeout(startScanner, 150);

        return () => {
            stateRef.current.isMounted = false;
            clearTimeout(timer);
            stopScanner();
        };
    }, [stopScanner, handleScanSuccess, handleScanFailure]);

    return { error, isProcessing };
}

export const BarcodeScanner = ({ onScanSuccess, onScanFailure, onClose }: BarcodeScannerProps) => {
    const { error, isProcessing } = useBarcodeScanner(onScanSuccess, onScanFailure);

    return (
        <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="w-full max-w-md bg-transparent relative rounded-3xl overflow-hidden shadow-2xl border border-white/10">
                <div className="absolute top-4 right-4 z-20">
                    <Button
                        variant="secondary"
                        size="icon"
                        className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/30 text-white border-0"
                        onClick={onClose}
                    >
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                <div className="absolute top-4 left-4 z-20">
                    <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                        <p className="text-white text-xs font-medium">Scanner Ativo</p>
                    </div>
                </div>

                <div id={SCANNER_REGION_ID} className="w-full bg-black min-h-[400px] overflow-hidden" />

                <div className="absolute bottom-10 left-0 right-0 z-20 flex justify-center px-6">
                    <p className="text-white text-sm font-medium text-center bg-black/60 px-6 py-3 rounded-2xl backdrop-blur-md border border-white/10 shadow-xl">
                        <ScannerStatusMessage error={error} isProcessing={isProcessing} />
                    </p>
                </div>
            </div>
        </div>
    );
};

function ScannerStatusMessage({ error, isProcessing }: { error: string | null; isProcessing: boolean }) {
    if (error) {
        return <span className="text-red-400">{error}</span>;
    }

    if (isProcessing) {
        return (
            <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Código detectado! Processando...
            </span>
        );
    }

    return <>Aponte a câmera para o código de barras</>;
}
