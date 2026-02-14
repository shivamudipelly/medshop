
import { Save } from 'lucide-react';

interface PrintSettingsProps {
    settings: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onSave: () => void;
    loading: boolean;
}

export default function PrintSettings({ settings, handleChange, onSave, loading }: PrintSettingsProps) {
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
                    <div className="bg-white w-64 p-4 shadow-sm border border-gray-200 text-xs font-mono leading-relaxed">
                        <div className="text-center font-bold text-sm border-b pb-2 mb-2">
                            {settings.print_header || 'Your Shop Name'}
                        </div>
                        <div className="space-y-1 text-gray-500">
                            <div className="flex justify-between"><span>Date:</span> <span>12/10/2026</span></div>
                            <div className="flex justify-between"><span>Bill No:</span> <span>#1001</span></div>
                        </div>
                        <div className="border-b border-t my-2 py-2">
                            <div className="flex justify-between"><span>1 x Dolo 650</span> <span>30.00</span></div>
                            <div className="flex justify-between"><span>2 x Azithral</span> <span>240.00</span></div>
                        </div>
                        <div className="flex justify-between font-bold text-sm mt-2">
                            <span>TOTAL</span>
                            <span>₹270.00</span>
                        </div>
                        <div className="text-center mt-4 text-[10px] text-gray-500 italic">
                            {settings.print_footer || 'Thank You!'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
