
import { Save } from 'lucide-react';

interface ShopInfoProps {
    settings: any;
    handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onSave: () => void;
    loading: boolean;
}

export default function ShopInfo({ settings, handleChange, onSave, loading }: ShopInfoProps) {
    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-border-color pb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Shop Information</h3>
                    <p className="text-sm text-gray-500">Manage your pharmacy details</p>
                </div>
                <button onClick={onSave} disabled={loading} className="btn-primary flex items-center gap-2">
                    <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Shop Name</label>
                    <div className="relative">
                        <input
                            name="shop_name"
                            value={settings.shop_name || ''}
                            onChange={handleChange}
                            className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="e.g. MedShop Pro"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                    <input
                        name="shop_phone"
                        value={settings.shop_phone || ''}
                        onChange={handleChange}
                        className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                        placeholder="+91 98765 43210"
                    />
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">GST Number</label>
                    <input
                        name="gst"
                        value={settings.gst || ''}
                        onChange={handleChange}
                        className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                        placeholder="22AAAAA0000A1Z5"
                    />
                </div>

                <div className="col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Address</label>
                    <textarea
                        name="shop_address"
                        value={settings.shop_address || ''}
                        onChange={handleChange}
                        rows={4}
                        className="w-full p-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                        placeholder="Enter complete shop address"
                    />
                </div>
            </div>
        </div>
    );
}
