
import { Button } from '@/shared/ui/button';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

interface ExportButtonsProps {
    data: any[];
    filename?: string;
}

const ExportButtons = ({ data, filename = 'relatorio-validade' }: ExportButtonsProps) => {

    const formatDataForExport = (items: any[]) => {
        return items.map(item => ({
            Produto: item.product?.description || item.productName || 'N/A',
            EAN: item.product?.ean || item.ean || 'N/A',
            Quantidade: item.quantity,
            Validade: item.expirationDate ? format(new Date(item.expirationDate), 'dd/MM/yyyy') : 'N/A',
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

    const handleExportPDF = () => {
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

    const handleExportExcel = () => {
        const formattedData = formatDataForExport(data);
        const worksheet = XLSX.utils.json_to_sheet(formattedData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Validades');
        XLSX.writeFile(workbook, `${filename}.xlsx`);
    };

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
