import { X } from 'lucide-react';

interface Batch {
    id: number;
    batch_number: string;
    selling_price: number;
    quantity: number;
    expiry_date: string;
    purchase_price: number;
    mrp: number;
}

interface BatchSelectionModalProps {
    medicineName: string;
    batches: Batch[];
    onClose: () => void;
    onSelect: (batch: Batch) => void;
}

export default function BatchSelectionModal({ medicineName, batches, onClose, onSelect }: BatchSelectionModalProps) {
    const isExpiringSoon = (expiryDate: string) => {
        const expiry = new Date(expiryDate);
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        return expiry < thirtyDaysFromNow;
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 animate-scale-in">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <div>
                        <h3 className="text-xl font-semibold text-gray-800">Select Batch</h3>
                        <p className="text-sm text-gray-500 mt-1">{medicineName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* Batches List */}
                <div className="p-6 max-h-96 overflow-auto">
                    {batches.length === 0 ? (
                        <div className="text-center py-10 text-gray-400">
                            No batches available for this medicine
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {batches.map((batch) => (
                                <button
                                    key={batch.id}
                                    onClick={() => onSelect(batch)}
                                    className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left"
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="font-mono text-sm font-medium text-gray-700">
                                                    Batch: {batch.batch_number}
                                                </span>
                                                {isExpiringSoon(batch.expiry_date) && (
                                                    <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full font-medium">
                                                        Expiring Soon
                                                    </span>
                                                )}
                                            </div>
                                            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm text-gray-600">
                                                <div>Selling Price: <span className="font-bold text-green-600">₹{batch.selling_price}</span></div>
                                                <div>MRP: <span className="font-medium">₹{batch.mrp || '-'}</span></div>
                                                <div>Available: <span className="font-bold">{batch.quantity} units</span></div>
                                                <div>Expiry: <span className={isExpiringSoon(batch.expiry_date) ? 'text-amber-600' : ''}>
                                                    {new Date(batch.expiry_date).toLocaleDateString()}
                                                </span></div>
                                            </div>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
