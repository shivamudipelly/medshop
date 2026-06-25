import { useState, useEffect } from 'react';
import { X, Printer, Loader } from 'lucide-react';
import type { SaleDetails } from '../../types';

interface PrintPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPrint: (updatedDetails: { customer_name: string; customer_phone: string }) => void;
    saleDetails: SaleDetails | null;
    loading: boolean;
}

export default function PrintPreviewModal({ isOpen, onClose, onPrint, saleDetails, loading }: PrintPreviewModalProps) {
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');

    useEffect(() => {
        if (saleDetails) {
            setCustomerName(saleDetails.customer_name || '');
            setCustomerPhone(saleDetails.customer_phone || '');
        }
    }, [saleDetails]);

    if (!isOpen || !saleDetails) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onPrint({ customer_name: customerName, customer_phone: customerPhone });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-up">
                <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <Printer className="w-5 h-5 text-primary" />
                        Print Receipt #{saleDetails.id}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="bg-blue-50 text-blue-800 text-sm p-3 rounded-lg border border-blue-100 mb-4">
                        Confirm or edit customer details before printing. These details will appear on the final receipt.
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Customer Name</label>
                        <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Enter customer name"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                        <input
                            type="text"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="Enter phone number"
                        />
                    </div>

                    <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary flex items-center gap-2"
                        >
                            {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                            Print Receipt
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
