import { Button } from '@/shared/ui/button';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { downloadSpreadsheet } from '@/infrastructure/spreadsheet/spreadsheet';
import { format } from 'date-fns';
import { formatDate } from '@/lib/dateOnly';

interface ExportItem {
    product: { ean: string; description: string };
    quantity: number;
    expirationDate: string;
    status: string;
    batchNumber?: string | null;
}

interface ExportButtonsProps {
    data: ExportItem[];
    filename?: string;
}

const ExportButtons = ({ data, filename = 'relatorio-validade' }: ExportButtonsProps) => {

    const formatDataForExport = (items: ExportItem[]) => {
        return items.map(item => ({
            Produto: item.product.description,
            EAN: item.product.ean,
            Quantidade: item.quantity,
            Validade: formatDate(item.expirationDate),
            Status: translateStatus(item.status),
            Lote: item.batchNumber || '-'
        }));
    };

    const translateStatus = (status: string) => {
        const map: Record<string, string> = {
            'safe': 'Seguro',
            'warning': 'Atenção',
            'danger': 'Crítico',
            'expired': 'Vencido'
        };
        return map[status] || status;
    };

    const handleExportPDF = async () => {
        const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import('jspdf'),
            import('jspdf-autotable'),
        ]);
        const doc = new jsPDF();
        const formattedData = formatDataForExport(data);

        // Header
        doc.setFontSize(18);
        doc.text('Relatório de Validade - DataCheck', 14, 22);
        doc.setFontSize(11);
        doc.text(`Gerado em: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 30);

        // Table
        autoTable(doc, {
            startY: 40,
            head: [['Produto', 'EAN', 'Qtd', 'Validade', 'Status', 'Lote']],
            body: formattedData.map(item => [
                item.Produto,
                item.EAN,
                item.Quantidade,
                item.Validade,
                item.Status,
                item.Lote
            ]),
            styles: { fontSize: 9 },
            headStyles: { fillColor: [41, 128, 185] },
        });

        doc.save(`${filename}.pdf`);
    };

    const handleExportExcel = () => downloadSpreadsheet(formatDataForExport(data), filename);

    return (
        <div className="flex gap-2">
            <Button
                variant="outline"
                size="sm"
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                onClick={handleExportPDF}
                disabled={!data.length}
            >
                <FileDown className="w-4 h-4" />
                PDF
            </Button>
            <Button
                variant="outline"
                size="sm"
                className="gap-2 text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                onClick={handleExportExcel}
                disabled={!data.length}
            >
                <FileSpreadsheet className="w-4 h-4" />
                Excel
            </Button>
        </div>
    );
};

export default ExportButtons;
