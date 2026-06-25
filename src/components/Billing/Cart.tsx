import { Trash2, Plus, Minus } from 'lucide-react';

interface CartProps {
    items: any[];
    onUpdateQty: (id: number, delta: number) => void;
    onRemove: (id: number) => void;
    subTotal: number;
    discount: number; // percentage
    tax: number;
    total: number;
    onCheckout: () => void;
    setDiscount: (val: number) => void;
}

export default function Cart({ items, onUpdateQty, onRemove, subTotal, discount, tax, total, onCheckout, setDiscount }: CartProps) {
    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <h3 className="font-bold text-slate-800">Current Bill</h3>
                <span className="text-sm text-slate-500">{items.length} Items</span>
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-3">
                {items.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                        Cart is empty
                    </div>
                ) : (
                    items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div className="flex-1">
                                <h4 className="font-medium text-slate-800">{item.name}</h4>
                                <div className="text-xs text-slate-500">
                                    ₹{item.price} / unit
                                    {item.batchNumber && <span className="ml-2 font-mono">• Batch: {item.batchNumber}</span>}
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="flex items-center bg-white rounded border border-slate-200">
                                    <button onClick={() => onUpdateQty(item.batchId, -1)} className="p-1 hover:bg-slate-100"><Minus className="w-3 h-3" /></button>
                                    <span className="px-2 text-sm font-medium">{item.qty}</span>
                                    <button onClick={() => onUpdateQty(item.batchId, 1)} className="p-1 hover:bg-slate-100"><Plus className="w-3 h-3" /></button>
                                </div>
                                <span className="font-bold text-slate-700 w-16 text-right">₹{item.price * item.qty}</span>
                                <button onClick={() => onRemove(item.batchId)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                    <span>Subtotal</span>
                    <span>₹{subTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600 items-center">
                    <span>Discount</span>
                    <div className="flex items-center gap-2">
                        <input
                            type="number"
                            value={discount === 0 ? '' : discount}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                    setDiscount(0);
                                    return;
                                }
                                const num = parseFloat(val);
                                if (!isNaN(num) && num >= 0 && num <= 100) {
                                    setDiscount(num);
                                }
                            }}
                            min="0"
                            max="100"
                            className="w-16 p-1 text-right border rounded text-sm"
                        />
                        <span className="text-xs">%</span>
                        <span className="text-xs text-slate-400">(-₹{(subTotal * (discount / 100)).toFixed(2)})</span>
                    </div>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                    <span>Tax</span>
                    <span>₹{tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-slate-800 pt-2 border-t border-slate-200">
                    <span>Total Payable</span>
                    <span>₹{total.toFixed(2)}</span>
                </div>

                <button
                    onClick={onCheckout}
                    disabled={items.length === 0}
                    className="w-full btn-primary py-3 mt-4 flex justify-center items-center gap-2 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Proceed to Pay
                </button>
            </div>
        </div>
    );
}
