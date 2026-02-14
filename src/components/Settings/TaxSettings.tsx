
import { Save, Receipt } from 'lucide-react';

interface TaxSettingsProps {
    settings: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onSave: () => void;
    loading: boolean;
}

export default function TaxSettings({ settings, handleChange, onSave, loading }: TaxSettingsProps) {
    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-border-color pb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Tax & Billing</h3>
                    <p className="text-sm text-gray-500">Configure default tax rates</p>
                </div>
                <button onClick={onSave} disabled={loading} className="btn-primary flex items-center gap-2">
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            <div className="card max-w-lg p-6 bg-white border border-border-color shadow-sm rounded-xl">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg">
                        <Receipt className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="font-bold text-gray-800">GST Configuration</h4>
                        <p className="text-xs text-gray-500">Applied to all new products by default</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Default GST %</label>
                        <div className="relative">
                            <input
                                type="number"
                                name="tax_rate"
                                value={settings.tax_rate || '0'}
                                onChange={handleChange}
                                className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all pl-4 pr-8"
                                placeholder="18"
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 font-medium">%</span>
                        </div>
                        <p className="text-xs text-amber-600 mt-2 bg-amber-50 p-2 rounded border border-amber-100">
                            Note: Changing this will not affect existing inventory batches, only new ones.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
