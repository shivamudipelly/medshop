import { useState, useEffect } from 'react';

interface PaymentModalProps {
    total: number;
    onClose: () => void;
    onConfirm: (data: any) => void;
}

export default function PaymentModal({ total, onClose, onConfirm }: PaymentModalProps) {
    const [method, setMethod] = useState('CASH'); // CASH, CARD, UPI
    const [customerName, setCustomerName] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [settings, setSettings] = useState<any>({});

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const data = await window.electronAPI.getSettings();
            const settingsObj = data.reduce((acc: any, curr: any) => ({ ...acc, [curr.key_name]: curr.value }), {});
            setSettings(settingsObj);
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    };

    const handleSubmit = () => {
        onConfirm({
            paymentMode: method,
            customerName,
            customerPhone
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
                <div className="bg-[#2C3E50] p-4 text-white flex justify-between items-center">
                    <h3 className="text-lg font-bold">Checkout</h3>
                    <button onClick={onClose} className="hover:text-slate-300">✕</button>
                </div>

                {/* Shop Info */}
                {settings.shop_name && (
                    <div className="px-6 pt-4 pb-2 border-b border-slate-100 text-center">
                        <h4 className="font-bold text-slate-800">{settings.shop_name}</h4>
                        {settings.shop_address && <p className="text-xs text-slate-500">{settings.shop_address}</p>}
                        {settings.shop_phone && <p className="text-xs text-slate-500">Ph: {settings.shop_phone}</p>}
                        {settings.gst_number && <p className="text-xs text-slate-500">GST: {settings.gst_number}</p>}
                    </div>
                )}

                <div className="p-6 space-y-6">
                    <div className="text-center">
                        <p className="text-slate-500 text-sm">Total Amount to Pay</p>
                        <h2 className="text-4xl font-bold text-[#2C3E50] mt-1">₹{total.toFixed(2)}</h2>
                    </div>

                    <div className="space-y-3">
                        <label className="block text-sm font-semibold text-slate-700">Payment Method</label>
                        <div className="grid grid-cols-3 gap-2">
                            {['CASH', 'CARD', 'UPI'].map(m => (
                                <button
                                    key={m}
                                    onClick={() => setMethod(m)}
                                    className={`py-2 px-4 rounded border font-medium transition-colors ${method === m
                                        ? "bg-[#27AE60] text-white border-[#27AE60]"
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                        }`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-slate-700 border-b pb-1">Customer Details (Optional)</h4>
                        <input
                            placeholder="Customer Name"
                            className="w-full p-2 border rounded"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                        />
                        <input
                            placeholder="Phone Number"
                            className="w-full p-2 border rounded"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                        />
                    </div>

                    <button
                        onClick={handleSubmit}
                        className="w-full btn-primary py-3 text-lg font-bold"
                    >
                        Complete Payment
                    </button>
                </div>
            </div>
        </div>
    );
}
