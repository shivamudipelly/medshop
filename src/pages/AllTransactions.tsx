import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, Loader, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { generateReceipt } from '../utils/receiptGenerator';
import PrintPreviewModal from '../components/Modals/PrintPreviewModal';
import type { SaleDetails } from '../types';

export default function AllTransactions() {
    const navigate = useNavigate();
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [printingId, setPrintingId] = useState<number | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SaleDetails | null>(null);

    useEffect(() => {
        loadTransactions();
    }, []);

    const loadTransactions = async () => {
        try {
            setLoading(true);
            const data = await window.electronAPI.getAllSales();
            setTransactions(data || []);
        } catch (error) {
            console.error("Failed to load transactions:", error);
            toast.error("Failed to load transactions");
        } finally {
            setLoading(false);
        }
    };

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

            // Refresh data to show any updates
            loadTransactions();

        } catch (error: any) {
            console.error("Print error:", error);
            toast.error("Failed to update/generate receipt");
        }
    };

    return (
        <div className="p-6 h-full flex flex-col space-y-6 animate-fade-in">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/')}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                    title="Back to Dashboard"
                >
                    <ArrowLeft className="w-6 h-6 text-slate-600" />
                </button>
                <h1 className="text-2xl font-bold text-slate-800">All Transactions</h1>
            </div>

            <div className="card flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-auto table-container">
                    <table className="data-table">
                        <thead className="sticky top-0 bg-white shadow-sm z-10">
                            <tr>
                                <th>Bill ID</th>
                                <th>Date</th>
                                <th>Customer</th>
                                <th>Items</th>
                                <th>Payment</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-10">
                                        <div className="flex justify-center items-center gap-2 text-slate-500">
                                            <Loader className="w-5 h-5 animate-spin" /> Loading transactions...
                                        </div>
                                    </td>
                                </tr>
                            ) : transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-10 text-slate-400">
                                        No transactions found.
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((tx: any) => (
                                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                                        <td>#{tx.id}</td>
                                        <td>
                                            {new Date(tx.sale_date).toLocaleDateString('en-IN', {
                                                day: 'numeric', month: 'short', year: 'numeric',
                                                hour: '2-digit', minute: '2-digit'
                                            })}
                                        </td>
                                        <td className="font-medium text-slate-700">
                                            {tx.customer_name || 'Walk-in'}
                                        </td>
                                        <td>{tx.item_count || 1} items</td>
                                        <td className="text-xs font-bold text-slate-500 uppercase">{tx.payment_mode || 'CASH'}</td>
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
                                                className="p-2 hover:bg-blue-50 text-blue-600 rounded transition-colors"
                                                title="Print Receipt"
                                            >
                                                {printingId === tx.id ? <Loader className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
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
