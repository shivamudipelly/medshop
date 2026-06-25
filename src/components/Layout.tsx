import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    FileBarChart,
    Settings,
    Store
} from 'lucide-react';
import { Toaster } from 'sonner';

export default function Layout() {
    const location = useLocation();
    const [shopName, setShopName] = useState('MedShop Pro');

    const fetchSettings = async () => {
        try {
            const settings = await window.electronAPI.getSettings();
            const nameSetting = settings.find((s: any) => s.key_name === 'shop_name');
            if (nameSetting) {
                setShopName(nameSetting.value);
            }
        } catch (error) {
            console.error("Failed to load shop name:", error);
        }
    };

    useEffect(() => {
        fetchSettings();

        // Listen for updates from Settings page
        window.addEventListener('settings-updated', fetchSettings);

        return () => {
            window.removeEventListener('settings-updated', fetchSettings);
        };
    }, []);

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
        { icon: Package, label: 'Inventory', path: '/inventory' },
        { icon: ShoppingCart, label: 'Billing', path: '/billing' },
        { icon: FileBarChart, label: 'Reports', path: '/reports' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    return (
        <div className="flex bg-bg-light text-text-primary font-sans overflow-hidden h-screen">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-border-color flex flex-col z-20 flex-shrink-0 transition-all duration-300">
                {/* Logo Area */}
                <div className="h-16 flex items-center gap-3 px-6 border-b border-gray-100/50 shrink-0" style={{ WebkitAppRegion: 'drag' } as any}>
                    <div className="bg-primary/10 p-2 rounded-xl">
                        <Store className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-bold text-lg text-gray-800 tracking-tight truncate">{shopName}</span>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group font-medium ${isActive
                                    ? "bg-primary text-white shadow-md shadow-indigo-200"
                                    : "text-gray-500 hover:bg-gray-50 hover:text-primary"
                                    }`}
                            >
                                <item.icon className={`w-5 h-5 ${isActive ? "text-white" : "group-hover:text-primary transition-colors"}`} />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer */}
                <div className="p-3 border-t border-border-color bg-gray-50/50">
                    <div className="text-center">
                        <p className="text-[10px] text-gray-400">v1.0.0 • Online</p>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 overflow-hidden flex flex-col relative bg-bg-light">
                {/* Drag Region for Main Content */}
                <div className="h-10 w-full absolute top-0 left-0 z-10" style={{ WebkitAppRegion: 'drag' } as any}></div>
                <div className="flex-1 overflow-hidden pt-6"> {/* Added padding top to account for drag region/window controls if they overlap */}
                    <Outlet />
                </div>
            </main>

            <Toaster position="top-right" richColors closeButton />
        </div>
    );
}
