import { Edit, Package, AlertCircle, Plus, Trash2 } from 'lucide-react';

interface InventoryTableProps {
    medicines: any[];
    onEdit: (med: any) => void;
    onAddBatch: (med: any) => void;
    onDelete: (med: any) => void;
}

export default function InventoryTable({ medicines, onEdit, onAddBatch, onDelete }: InventoryTableProps) {
    return (
        <div className="flex-1 overflow-auto rounded-xl">
            <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-gray-50 z-10 shadow-sm">
                    <tr>
                        {['ID', 'Medicine', 'Category', 'Manufacturer', 'Stock', 'MRP', 'Price', 'Expiry', 'Actions'].map((h) => (
                            <th key={h} className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-border-color bg-white">
                    {medicines.map((med) => {
                        const stock = med.total_stock || 0;
                        const isLow = stock < 10;
                        const isExpiring = med.nearest_expiry && new Date(med.nearest_expiry) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

                        return (
                            <tr key={med.id} className="hover:bg-gray-50/50 transition-colors group">
                                <td className="py-3 px-4 font-mono text-xs text-gray-400">#{med.id}</td>
                                <td className="py-3 px-4">
                                    <div>
                                        <p className="font-semibold text-gray-800">{med.name}</p>
                                        <p className="text-xs text-gray-500">{med.generic_name}</p>
                                    </div>
                                </td>
                                <td className="py-3 px-4">
                                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                                        {med.category || 'General'}
                                    </span>
                                </td>
                                <td className="py-3 px-4 text-sm text-gray-600">{med.manufacturer || '-'}</td>

                                <td className="py-3 px-4">
                                    <div className={`flex items-center gap-2 ${isLow ? 'text-rose-600' : 'text-emerald-600'}`}>
                                        <span className="font-bold">{stock}</span>
                                        {isLow && <span className="text-[10px] px-1.5 py-0.5 bg-rose-100 rounded-full font-bold">LOW</span>}
                                    </div>
                                </td>
                                <td className="py-3 px-4 text-gray-500">
                                    <span className="line-through text-xs mr-1">₹</span>{med.mrp || '-'}
                                </td>
                                <td className="py-3 px-4 font-medium text-gray-700">₹{med.min_price || med.price || '0.00'}</td>
                                <td className="py-3 px-4">
                                    <div className={`flex items-center gap-1.5 ${isExpiring ? 'text-amber-600' : 'text-gray-600'}`}>
                                        {isExpiring && <AlertCircle className="w-3 h-3" />}
                                        <span className="text-sm">
                                            {med.nearest_expiry ? new Date(med.nearest_expiry).toLocaleDateString() : '-'}
                                        </span>
                                    </div>
                                </td>
                                <td className="py-3 px-4">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => onEdit(med)}
                                            className="p-1.5 hover:bg-white hover:shadow-sm border border-transparent hover:border-gray-200 rounded-lg text-gray-400 hover:text-primary transition-all"
                                            title="Edit Medicine"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => onAddBatch(med)}
                                            className="p-1.5 hover:bg-emerald-50 hover:shadow-sm border border-transparent hover:border-emerald-200 rounded-lg text-gray-400 hover:text-emerald-600 transition-all"
                                            title="Add Batch"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => onDelete(med)}
                                            className="p-1.5 hover:bg-red-50 hover:shadow-sm border border-transparent hover:border-red-200 rounded-lg text-gray-400 hover:text-red-600 transition-all"
                                            title="Delete Medicine"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                    {medicines.length === 0 && (
                        <tr>
                            <td colSpan={8} className="text-center py-20 text-gray-400">
                                <div className="flex flex-col items-center justify-center opacity-50">
                                    <Package className="w-12 h-12 mb-3" />
                                    <p>No medicines found.</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div >
    );
}
