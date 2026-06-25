import { Printer, Loader } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateReceipt } from '../../utils/receiptGenerator';
import { toast } from 'sonner';
import PrintPreviewModal from '../Modals/PrintPreviewModal';
import type { SaleDetails } from '../../types';

export default function RecentTransactions({ transactions, onUpdate }: { transactions: any[], onUpdate?: () => void }) {
    const navigate = useNavigate();
    const [printingId, setPrintingId] = useState<number | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SaleDetails | null>(null);

    const handlePrintClick = async (saleId: number) => {
        setPrintingId(saleId);
        try {
            const saleDetails = await window.electronAPI.getSaleDetails(saleId);
            if (saleDetails) {
                setSelectedSale(saleDetails);
                setIsModalOpen(true);
            } else {
                toast.error("Failed to load sale details");
            }
        } catch (error: any) {
            console.error("Fetch error:", error);
            toast.error(`Error: ${error.message}`);
        } finally {
            setPrintingId(null);
        }
    };

    const handleConfirmPrint = async (updatedDetails: { customer_name: string; customer_phone: string }) => {
        if (!selectedSale) return;

        try {
            await window.electronAPI.updateSaleCustomer(selectedSale.id, updatedDetails.customer_name, updatedDetails.customer_phone);

            const settings = await window.electronAPI.getSettings();

            // Merge updated details with selected sale
            const finalSaleDetails = {
                ...selectedSale,
                customer_name: updatedDetails.customer_name,
                customer_phone: updatedDetails.customer_phone
            };

            generateReceipt(finalSaleDetails, settings);
            toast.success("Receipt generated & details updated");
            setIsModalOpen(false);

            // Refresh parent data
            if (onUpdate) onUpdate();

        } catch (error: any) {
            console.error("Print error:", error);
            toast.error("Failed to update/generate receipt");
        }
    };

    return (
        <div className="card p-6 lg:col-span-2 flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Recent Transactions</h3>
                <button onClick={() => navigate('/transactions')} className="text-sm text-blue-600 font-medium hover:underline">View All</button>
            </div>
            <div className="flex-1 overflow-auto table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Bill ID</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map((tx: any) => (
                            <tr key={tx.id}>
                                <td>#{tx.id}</td>
                                <td className="font-medium text-slate-700">
                                    {tx.customer_name || 'Walk-in'}
                                </td>
                                <td>{tx.item_count || 1} items</td>
                                <td className="font-bold">₹{tx.total_amount}</td>
                                <td>
                                    <span className={`px-2 py-1 text-xs font-bold rounded-full ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                        {tx.status || 'PAID'}
                                    </span>
                                </td>
                                <td>
                                    <button
                                        onClick={() => handlePrintClick(tx.id)}
                                        disabled={printingId === tx.id}
                                        className="p-1 hover:bg-slate-100 rounded text-slate-600"
                                        title="Print Receipt"
                                    >
                                        {printingId === tx.id ? <Loader className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {transactions.length === 0 && (
                            <tr>
                                <td colSpan={6} className="text-center py-8 text-slate-400">
                                    No recent transactions found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <PrintPreviewModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onPrint={handleConfirmPrint}
                saleDetails={selectedSale}
                loading={false}
            />
        </div>
    );
}
