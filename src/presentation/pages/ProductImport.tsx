import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2, Play } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useProductsImport } from '../contexts/ProductsImportContext';
import * as XLSX from 'xlsx';

// Definição local do resultado acumulado
interface BatchImportResult {
    success: boolean;
    total: number;
    processed: number;
    succeeded: number;
    failed: number;
    errors: string[];
}

const ProductImport = () => {
    const productsImport = useProductsImport();
    const [file, setFile] = useState<File | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    // Estado dos dados lidos do Excel
    const [previewData, setPreviewData] = useState<any[]>([]);
    const [totalRows, setTotalRows] = useState(0);

    // Estado do progresso
    const [progress, setProgress] = useState(0);
    const [importResult, setImportResult] = useState<BatchImportResult | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const processFile = async (selectedFile: File) => {
        setFile(selectedFile);
        setImportResult(null);
        setPreviewData([]);
        setTotalRows(0);
        setProgress(0);
        setIsReading(true);

        try {
            const data = await readExcelFile(selectedFile);
            setPreviewData(data);
            setTotalRows(data.length);
        } catch (error) {
            console.error('Erro ao ler arquivo:', error);
            setImportResult({
                success: false,
                total: 0,
                processed: 0,
                succeeded: 0,
                failed: 0,
                errors: [error instanceof Error ? error.message : 'Erro ao ler arquivo Excel']
            });
        } finally {
            setIsReading(false);
        }
    };

    const readExcelFile = (file: File): Promise<any[]> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const json = XLSX.utils.sheet_to_json(worksheet);
                    resolve(json);
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = (error) => reject(error);
            reader.readAsArrayBuffer(file);
        });
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0];
        if (selectedFile) {
            processFile(selectedFile);
        }
    };

    const handleDrop = (event: React.DragEvent) => {
        event.preventDefault();
        const droppedFile = event.dataTransfer.files[0];
        if (droppedFile) {
            processFile(droppedFile);
        }
    };

    const handleDragOver = (event: React.DragEvent) => {
        event.preventDefault();
    };

    const handleImport = async () => {
        if (!previewData.length) return;

        setIsImporting(true);
        setImportResult(null);
        setProgress(0);

        const BATCH_SIZE = 50;
        const total = previewData.length;
        let processed = 0;
        let succeeded = 0;
        let failed = 0;
        const allErrors: string[] = [];

        // Dividir em lotes
        for (let i = 0; i < total; i += BATCH_SIZE) {
            const chunk = previewData.slice(i, i + BATCH_SIZE);

            try {
                const result = await productsImport.importBatch(chunk);

                if (result.success) {
                    succeeded += result.imported;
                    // Se o backend reportou sucesso total, assumimos que todos do lote foram processados
                    // (O backend retorna imported count correto)
                } else {
                    // Falha parcial ou total no lote
                    failed += chunk.length - result.imported;
                    succeeded += result.imported;
                    if (result.errors) allErrors.push(...result.errors);
                }
            } catch (error) {
                console.error(`Erro no lote ${i}:`, error);
                failed += chunk.length;
                allErrors.push(`Erro no lote iniciando em ${i}: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
            }

            processed += chunk.length;

            // Atualizar progresso visual garante no mínimo 1% se começou
            const currentProgress = Math.round((processed / total) * 100);
            setProgress(currentProgress);
        }

        setImportResult({
            success: failed === 0,
            total,
            processed,
            succeeded,
            failed,
            errors: allErrors
        });

        setIsImporting(false);
    };

    const handleClear = () => {
        setFile(null);
        setImportResult(null);
        setPreviewData([]);
        setTotalRows(0);
        setProgress(0);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <AppLayout title="Importar Produtos">
            <div className="max-w-2xl mx-auto space-y-6">
                <Card className="border-0 shadow-card">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileSpreadsheet className="w-6 h-6 text-primary" />
                            Importar Planilha de Produtos
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Drop Zone */}
                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onClick={() => !isImporting && fileInputRef.current?.click()}
                            className={`
                                border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
                                transition-all
                                ${isImporting ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary hover:bg-primary/5'}
                                ${file ? 'border-primary bg-primary/5' : 'border-muted-foreground/30'}
                            `}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.ods"
                                onChange={handleFileSelect}
                                className="hidden"
                                disabled={isImporting}
                            />

                            {isReading ? (
                                <div className="flex flex-col items-center">
                                    <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                                    <p className="font-medium">Lendo arquivo...</p>
                                </div>
                            ) : (
                                <>
                                    <Upload className={`w-12 h-12 mx-auto mb-4 ${file ? 'text-primary' : 'text-muted-foreground'}`} />

                                    {file ? (
                                        <div>
                                            <p className="font-medium text-foreground">{file.name}</p>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                {(file.size / 1024).toFixed(1)} KB • {totalRows} linhas encontradas
                                            </p>
                                        </div>
                                    ) : (
                                        <div>
                                            <p className="font-medium text-foreground">
                                                Arraste a planilha aqui ou clique para selecionar
                                            </p>
                                            <p className="text-sm text-muted-foreground mt-1">
                                                Formatos aceitos: .xlsx, .xls, .ods
                                            </p>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Barra de Progresso */}
                        {isImporting && (
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm font-medium">
                                    <span>Progresso</span>
                                    <span>{progress}%</span>
                                </div>
                                <div className="w-full bg-secondary h-2.5 rounded-full overflow-hidden">
                                    <div
                                        className="bg-primary h-full transition-all duration-300 ease-out"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground text-center">
                                    Processando lote... Por favor, não feche esta página.
                                </p>
                            </div>
                        )}

                        {/* Botões */}
                        <div className="flex gap-3">
                            <Button
                                onClick={handleImport}
                                disabled={!file || isReading || isImporting || totalRows === 0}
                                className="flex-1"
                            >
                                {isImporting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Importando...
                                    </>
                                ) : (
                                    <>
                                        <Play className="w-4 h-4 mr-2" />
                                        Iniciar Importação ({totalRows} itens)
                                    </>
                                )}
                            </Button>
                            {file && !isImporting && (
                                <Button variant="outline" onClick={handleClear}>
                                    Limpar
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Resultado */}
                {importResult && !isImporting && (
                    <Card className={`border-0 shadow-card ${importResult.success ? 'bg-status-safe/10' : 'bg-status-warning/10'}`}>
                        <CardContent className="p-6">
                            <div className="flex items-start gap-4">
                                {importResult.success ? (
                                    <CheckCircle2 className="w-8 h-8 text-status-safe flex-shrink-0" />
                                ) : (
                                    <AlertCircle className="w-8 h-8 text-status-warning flex-shrink-0" />
                                )}
                                <div className="flex-1">
                                    <p className="font-medium text-lg">
                                        {importResult.success ? 'Importação Concluída!' : 'Importação com Erros'}
                                    </p>
                                    <p className="text-muted-foreground mt-1">
                                        Total processado: {importResult.processed} / {importResult.total}
                                        <br />
                                        <span className="text-green-600">Sucessos: {importResult.succeeded}</span>
                                        {' • '}
                                        <span className="text-red-600">Falhas: {importResult.failed}</span>
                                    </p>

                                    {(importResult.errors?.length ?? 0) > 0 && (
                                        <div className="mt-4 bg-white/50 rounded-md p-3 max-h-60 overflow-y-auto">
                                            <p className="text-sm font-medium mb-2 text-destructive">Erros encontrados:</p>
                                            <ul className="text-sm text-muted-foreground space-y-1">
                                                {importResult.errors.map((error, i) => (
                                                    <li key={i} className="border-b border-border/50 last:border-0 pb-1">
                                                        • {error}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
};

export default ProductImport;
