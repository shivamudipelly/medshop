
import { useState, useEffect } from 'react';
import { Store, Receipt, Database, Shield, Printer } from 'lucide-react';
import { toast } from 'sonner';

import ShopInfo from '../components/Settings/ShopInfo';
import TaxSettings from '../components/Settings/TaxSettings';
import PrintSettings from '../components/Settings/PrintSettings';
import BackupSettings from '../components/Settings/BackupSettings';

export default function Settings() {
    const [activeSection, setActiveSection] = useState('shop');
    const [settings, setSettings] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [saveLoading, setSaveLoading] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        try {
            const data = await window.electronAPI.getSettings();
            // Convert array [{key_name, value}] to object
            const settingsObj = data.reduce((acc: any, curr: any) => ({ ...acc, [curr.key_name]: curr.value }), {});
            setSettings(settingsObj);
        } catch (error) {
            console.error("Failed to load settings:", error);
            toast.error("Failed to load settings");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaveLoading(true);
        try {
            // Save each key
            await Promise.all(Object.entries(settings).map(([key, value]) =>
                window.electronAPI.saveSetting(key, value as string)
            ));

            // Dispatch event to update other components (Sidebar, etc.)
            window.dispatchEvent(new Event('settings-updated'));

            toast.success('Settings saved successfully!');
        } catch (err) {
            console.error(err);
            toast.error('Failed to save settings');
        } finally {
            setSaveLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setSettings({ ...settings, [e.target.name]: e.target.value });
    };

    const menuItems = [
        { id: 'shop', label: 'Shop Info', icon: Store, desc: 'Address, Contact, GST' },
        { id: 'billing', label: 'Tax Settings', icon: Receipt, desc: 'GST Rates, Defaults' },
        { id: 'print', label: 'Print Settings', icon: Printer, desc: 'Header, Footer, Size' },
        { id: 'backup', label: 'Backup', icon: Database, desc: 'Import/Export Data' },
        { id: 'security', label: 'Security', icon: Shield, desc: 'Password, Login' },
    ];

    if (loading) return <div className="p-10 text-center text-gray-500">Loading settings...</div>;

    return (
        <div className="flex flex-col h-[calc(100vh-20px)] gap-4 animate-fade-in p-6">
            <div className="flex-shrink-0">
                <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
                <p className="text-sm text-gray-500">Manage your shop preferences and system configuration</p>
            </div>

            <div className="flex-1 bg-white rounded-xl shadow-sm border border-border-color flex overflow-hidden relative">
                {/* Left Sidebar Pane */}
                <div className="w-64 bg-gray-50/50 border-r border-border-color flex flex-col flex-shrink-0">
                    <div className="p-3 space-y-1 overflow-y-auto flex-1">
                        {menuItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => setActiveSection(item.id)}
                                className={`w-full flex items-center gap-3 px-3 py-3 text-left rounded-lg transition-all duration-200 group ${activeSection === item.id
                                    ? 'bg-white text-primary shadow-sm ring-1 ring-border-color'
                                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                    }`}
                            >
                                <div className={`p-1.5 rounded-md transition-colors ${activeSection === item.id ? 'bg-indigo-50 text-primary' : 'text-gray-400 group-hover:text-gray-600'
                                    }`}>
                                    <item.icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-medium text-sm leading-tight">{item.label}</h3>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Sidebar Footer Info */}
                    <div className="p-4 border-t border-border-color text-xs text-center text-gray-400">
                        MedShop Pro v1.0.0
                    </div>
                </div>

                {/* Right Content Pane */}
                <div className="flex-1 overflow-y-auto bg-white p-8">
                    <div className="max-w-4xl mx-auto">
                        {activeSection === 'shop' && <ShopInfo settings={settings} handleChange={handleChange} onSave={handleSave} loading={saveLoading} />}
                        {activeSection === 'billing' && <TaxSettings settings={settings} handleChange={handleChange} onSave={handleSave} loading={saveLoading} />}
                        {activeSection === 'print' && <PrintSettings settings={settings} handleChange={handleChange} onSave={handleSave} loading={saveLoading} />}
                        {activeSection === 'backup' && <BackupSettings settings={settings} />}

                        {['security'].includes(activeSection) && (
                            <div className="flex flex-col items-center justify-center h-full py-20 text-center opacity-40 select-none">
                                <div className="p-8 bg-gray-50 rounded-full mb-6">
                                    {(() => {
                                        const ItemIcon = menuItems.find(m => m.id === activeSection)?.icon;
                                        return ItemIcon ? <ItemIcon className="w-16 h-16 text-gray-400" /> : null;
                                    })()}
                                </div>
                                <h3 className="text-2xl font-bold text-gray-800 mb-2">{menuItems.find(m => m.id === activeSection)?.label}</h3>
                                <p className="text-gray-500 text-lg">Coming in the next update</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
