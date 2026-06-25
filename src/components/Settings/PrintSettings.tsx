
import { Save } from 'lucide-react';
import { getReceiptHtml } from '../../utils/receiptGenerator';
import type { SaleDetails } from '../../types';

interface PrintSettingsProps {
    settings: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onSave: () => void;
    loading: boolean;
}

export default function PrintSettings({ settings, handleChange, onSave, loading }: PrintSettingsProps) {

    // Convert settings object to array for the generator
    const settingsArray = Object.keys(settings).map(key => ({
        key_name: key,
        value: settings[key]
    }));

    // Dummy sale data for preview
    const sampleSale: SaleDetails = {
        id: 1001,
        total_amount: 270.00,
        discount: 0,
        tax: 0,
        payment_mode: 'cash',
        // status property removed to match interface
        sale_date: new Date().toISOString(),
        customer_name: 'John Doe',
        customer_phone: '9876543210',
        customer_address: '',
        items: [
            {
                id: 1,
                quantity: 1,
                price_per_unit: 30.00,
                total_price: 30.00,
                medicine_name: 'Dolo 650',
                batch_number: 'B123',
                expiry_date: '2026-12-31'
            },
            {
                id: 2,
                quantity: 2,
                price_per_unit: 120.00,
                total_price: 240.00,
                medicine_name: 'Azithral 500',
                batch_number: 'A456',
                expiry_date: '2025-10-31'
            }
        ]
    };

    const previewHtml = getReceiptHtml(sampleSale, settingsArray, true);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-border-color pb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Print Configuration</h3>
                    <p className="text-sm text-gray-500">Customize your receipt layout</p>
                </div>
                <button onClick={onSave} disabled={loading} className="btn-primary flex items-center gap-2">
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form */}
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Receipt Header</label>
                        <input
                            name="print_header"
                            value={settings.print_header || ''}
                            onChange={handleChange}
                            className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            placeholder="e.g. MedShop Pharmacy"
                        />
                        <p className="text-xs text-gray-500 mt-1">Appears at the very top (usually shop name)</p>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Drug License No</label>
                        <input
                            name="shop_dl_no"
                            value={settings.shop_dl_no || ''}
                            onChange={handleChange}
                            className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            placeholder="e.g. TS/HYD/20/12345"
                        />
                        <p className="text-xs text-gray-500 mt-1">Displayed in the header below phone number</p>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Receipt Footer</label>
                        <textarea
                            name="print_footer"
                            value={settings.print_footer || ''}
                            onChange={handleChange}
                            rows={3}
                            className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            placeholder="e.g. Thank you for your visit! Get Well Soon."
                        />
                        <p className="text-xs text-gray-500 mt-1">Appears at the bottom of the bill</p>
                    </div>
                </div>

                {/* Preview */}
                <div className="bg-gray-100 p-6 rounded-xl border border-dashed border-gray-300 flex flex-col items-center justify-center">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Receipt Preview</h4>
                    <div className="bg-white shadow-lg overflow-hidden border border-gray-200" style={{ width: '300px', height: '450px' }}>
                        <iframe
                            srcDoc={previewHtml}
                            title="Receipt Preview"
                            style={{ width: '100%', height: '100%', border: 'none' }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
