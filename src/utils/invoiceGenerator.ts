import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CartItem } from '../types';

interface InvoiceData {
    saleId: number;
    customerName: string;
    customerPhone: string;
    items: CartItem[];
    totalAmount: number;
    discount?: number;
    date: Date;
}

export const generateInvoice = (data: InvoiceData) => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.text('MEDSHOP PHARMACY', 105, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.text('123 Medical Road, Health City, 560001', 105, 22, { align: 'center' });
    doc.text('Phone: +91 98765 43210', 105, 27, { align: 'center' });

    doc.line(10, 32, 200, 32);

    // Bill Details
    doc.setFontSize(12);
    doc.text('INVOICE', 10, 45);

    doc.setFontSize(10);
    doc.text(`Invoice No: INV-${data.saleId}`, 10, 55);
    doc.text(`Date: ${data.date.toLocaleDateString()} ${data.date.toLocaleTimeString()}`, 10, 60);

    // Customer Details
    doc.text(`Customer: ${data.customerName}`, 140, 55);
    doc.text(`Phone: ${data.customerPhone}`, 140, 60);

    // Items Table
    const tableColumn = ["Item", "Batch", "Qty", "Price", "Total"];
    const tableRows = data.items.map(item => [
        item.medicineName,
        item.batchNumber,
        item.quantity,
        `₹${item.price.toFixed(2)}`,
        `₹${(item.quantity * item.price).toFixed(2)}`
    ]);

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: 70,
        theme: 'grid',
        styles: { fontSize: 9 },
        headStyles: { fillColor: [22, 163, 74] } // Emerald 600
    });

    // Totals
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    const rightAlign = 190;

    doc.setFontSize(10);
    doc.text(`Subtotal:`, 140, finalY);
    doc.text(`₹${(data.totalAmount + (data.discount || 0)).toFixed(2)}`, rightAlign, finalY, { align: 'right' });

    if (data.discount && data.discount > 0) {
        doc.text(`Discount:`, 140, finalY + 5);
        doc.text(`-₹${data.discount.toFixed(2)}`, rightAlign, finalY + 5, { align: 'right' });
    }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total:`, 140, finalY + 12);
    doc.text(`₹${data.totalAmount.toFixed(2)}`, rightAlign, finalY + 12, { align: 'right' });

    // Footer
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for your business!', 105, 280, { align: 'center' });

    // Save
    doc.save(`invoice_${data.saleId}.pdf`);
};
