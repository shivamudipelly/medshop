import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportToPDF = (title: string, columns: string[], data: any[]) => {
    const doc = new jsPDF();
    doc.text(title, 14, 20);

    autoTable(doc, {
        head: [columns],
        body: data,
        startY: 30,
    });

    doc.save(`${title.toLowerCase().replace(/\s/g, '_')}.pdf`);
};
