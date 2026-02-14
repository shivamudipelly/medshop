import { Outlet, Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    FileBarChart,
    Settings
} from 'lucide-react';
import { Toaster } from 'sonner';

export default function Layout() {
    const location = useLocation();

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
                <div className="p-6 border-b border-border-color">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-bold text-white text-xl shadow-md">
                            +
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-gray-900">MedShop Pro</h1>
                            <p className="text-xs text-text-secondary uppercase tracking-wider">Pharmacy System</p>
                        </div>
                    </div>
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
                <div className="flex-1 overflow-hidden">
                    <Outlet />
                </div>
            </main>

            <Toaster position="top-right" richColors closeButton />
        </div>
    );
}
