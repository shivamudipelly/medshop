import type { SaleDetails } from '../types';

export const getReceiptHtml = (sale: SaleDetails, settings: any[], isPreview: boolean = false) => {
    // Debug settings as requested
    console.log('Receipt Settings:', settings);

    const getSetting = (key: string) => settings.find((s: any) => s.key_name === key)?.value || '';

    const shopName = getSetting('shop_name') || 'MedShop Pharmacy';
    const address = getSetting('address') || getSetting('shop_address') || '';
    const phone = getSetting('phone') || getSetting('shop_phone') || '';
    const dlNo = getSetting('shop_dl_no') || '';
    const gst = getSetting('gst') || '';
    const footerText = getSetting('print_footer') || 'Thank You! Get Well Soon!';

    // Use dummy ID for preview if sale.id is undefined or if it's a preview dummy object
    const billNo = sale.id || 'XXXX';

    // Handle sale_date (string or potentially Date from DB)
    let saleDate = '';
    try {
        const dateObj = new Date(sale.sale_date);
        saleDate = isNaN(dateObj.getTime()) ? new Date().toLocaleString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }) : dateObj.toLocaleString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    } catch (e) {
        saleDate = new Date().toLocaleString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    }

    const customerName = sale.customer_name || 'Walk-in Customer';

    // Calculate totals safely
    const subTotal = sale.items.reduce((sum: number, item: any) => sum + (parseFloat(item.total_price) || 0), 0);
    const totalQty = sale.items.reduce((sum: number, item: any) => sum + (parseInt(item.quantity) || 0), 0);
    const discount = parseFloat(sale.discount as any) || 0;
    const tax = parseFloat(sale.tax as any) || 0;
    const grandTotal = parseFloat(sale.total_amount as any) || 0;
    const savings = discount > 0 ? discount : 0;

    // Calculate Discount Percentage
    const discountPercent = subTotal > 0 ? ((discount / subTotal) * 100).toFixed(1) : '0';

    // Generate Items HTML
    const itemsHtml = sale.items.map(item => `
        <div class="item-row">
            <div class="item-name">${item.medicine_name}</div>
            <div class="item-sub">
                <span style="width: 45%;">B:${item.batch_number} E:${new Date(item.expiry_date).toLocaleDateString('en-IN', { month: '2-digit', year: '2-digit' })}</span>
                <span style="width: 35%; text-align: right;">${item.quantity} x ${(parseFloat(item.price_per_unit as any) || 0).toFixed(2)}</span>
                <span style="width: 20%; text-align: right;" class="bold">${(parseFloat(item.total_price as any) || 0).toFixed(2)}</span>
            </div>
        </div>
    `).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Receipt #${billNo}</title>
    <style>
        /* --- CSS STYLES --- */
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: #e2e8f0;
            font-family: 'Courier New', Courier, monospace;
            display: flex;
            justify-content: center;
            padding: 20px;
            margin: 0;
        }
        .receipt-card {
            background-color: #ffffff;
            width: 320px; /* 80mm standard */
            padding: 15px;
            color: #000;
            box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
        }
        /* Mode-specific overrides */
        .preview-mode {
            padding: 0;
            background-color: transparent;
            transform-origin: top left; 
        }
        .preview-mode .receipt-card {
            box-shadow: none;
            width: 100%;
            margin: 0 auto;
        }
        
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .flex-between { display: flex; justify-content: space-between; }
        .bold { font-weight: bold; }
        
        /* Header */
        .shop-name { font-size: 20px; font-weight: bold; margin-bottom: 5px; text-transform: uppercase; }
        .shop-details { font-size: 12px; margin-bottom: 2px; }
        
        .divider { border-top: 1px dashed #000; margin: 10px 0; }
        
        /* Meta */
        .meta-info { font-size: 12px; line-height: 1.5; }
        
        /* Items */
        .item-row { font-size: 12px; margin-bottom: 8px; display: flex; flex-direction: column; }
        .item-name { font-weight: bold; }
        .item-sub { display: flex; justify-content: space-between; font-size: 11px; color: #333; }
        
        /* Totals */
        .totals-container { font-size: 13px; line-height: 1.6; }
        .grand-total { font-size: 16px; font-weight: bold; margin-top: 5px; padding-top: 5px; border-top: 1px solid #000; }
        .savings { text-align: center; font-size: 12px; margin-top: 10px; padding: 5px; border: 1px dotted #000; border-radius: 4px; }
        
        /* Footer */
        .footer { text-align: center; font-size: 11px; margin-top: 15px; }
        
        /* Print Button */
        .print-btn {
            display: block; width: 100%; padding: 10px; margin-top: 20px;
            background-color: #2563eb; color: white; border: none; font-weight: bold; cursor: pointer;
        }
        
        @media print {
            body { background-color: #fff; padding: 0; }
            .receipt-card { box-shadow: none; width: 100%; max-width: 320px; margin: 0; padding: 0; }
            .print-btn { display: none; }
        }
    </style>
</head>
<body class="${isPreview ? 'preview-mode' : ''}">
    <div class="receipt-card">
        <div class="text-center">
            <div class="shop-name">${shopName}</div>
            ${address ? `<div class="shop-details">${address}</div>` : ''}
            ${phone ? `<div class="shop-details">Ph: ${phone}</div>` : ''}
            ${dlNo ? `<div class="shop-details">D.L. No: ${dlNo}</div>` : ''}
            ${gst ? `<div class="shop-details">GSTIN: ${gst}</div>` : ''}
        </div>

        <div class="divider"></div>

        <div class="meta-info">
            <div class="flex-between">
                <span>Bill: <span class="bold">#${billNo}</span></span>
                <span>${saleDate}</span>
            </div>
            <div class="flex-between">
                <span>Pt: <span class="bold">${customerName}</span></span>
                ${sale.customer_phone ? `<span>Ph: ${sale.customer_phone}</span>` : ''}
            </div>
        </div>

        <div class="divider"></div>

        <div class="flex-between bold" style="font-size: 12px; margin-bottom: 5px;">
            <span>Item / Batch / Exp</span>
            <span>Qty x Rate</span>
            <span>Amt</span>
        </div>

        <div>
            ${itemsHtml}
        </div>

        <div class="divider"></div>

        <div class="totals-container">
            <div class="flex-between">
                <span>Total Items:</span>
                <span>${totalQty}</span>
            </div>
            <div class="flex-between">
                <span>Subtotal:</span>
                <span>₹${subTotal.toFixed(2)}</span>
            </div>
            ${discount > 0 ? `
            <div class="flex-between">
                <span>Discount (${parseFloat(discountPercent) > 0 ? discountPercent + '%' : ''}):</span>
                <span>-₹${discount.toFixed(2)}</span>
            </div>` : ''}
            ${tax > 0 ? `
            <div class="flex-between">
                <span>Tax (GST):</span>
                <span>+₹${tax.toFixed(2)}</span>
            </div>` : ''}
            <div class="flex-between grand-total">
                <span>NET PAYABLE:</span>
                <span>₹${grandTotal}</span>
            </div>
        </div>

        ${savings > 0 ? `
        <div class="savings bold">
            You Saved: ₹${savings.toFixed(2)}!
        </div>` : ''}

        <div class="footer">
            <p>${footerText}</p>
            <p class="disclaimer">Medicines once sold will not be taken back.</p>
        </div>

        ${!isPreview ? '<button class="print-btn" onclick="window.print()">PRINT RECEIPT</button>' : ''}
    </div>
    ${!isPreview ? '<script>window.onload = function() { window.print(); }</script>' : ''}
</body>
</html>
    `;
};

export const generateReceipt = (sale: SaleDetails, settings: any[]) => {
    const receiptHtml = getReceiptHtml(sale, settings, false);

    // Open print window
    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (printWindow) {
        printWindow.document.write(receiptHtml);
        printWindow.document.close();
    } else {
        alert('Pop-up blocked! Please allow pop-ups for this site to print receipts.');
    }
};
