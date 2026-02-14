import { useEffect, useState } from 'react';
import { BadgeIndianRupee, AlertTriangle, FileClock, TrendingUp } from 'lucide-react';
import StatsCard from '../components/Dashboard/StatsCard';
import SalesChart from '../components/Dashboard/SalesChart';
import RecentTransactions from '../components/Dashboard/RecentTransactions';
import TopSellingProducts from '../components/Dashboard/TopSellingProducts';
import { toast } from 'sonner';

export default function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        todaySales: 0,
        monthlyRevenue: 0,
        lowStock: 0,
        pendingBills: 0
    });
    const [salesTrend, setSalesTrend] = useState<any[]>([]);
    const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
    const [topProducts, setTopProducts] = useState<any[]>([]);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // 30s refresh
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            const [baseStats, monthly, top, recent, trend, pending] = await Promise.all([
                window.electronAPI.getDashboardStats(),
                window.electronAPI.getMonthlyRevenue(),
                window.electronAPI.getTopProducts(),
                window.electronAPI.getRecentSales(),
                window.electronAPI.getSalesTrend(),
                window.electronAPI.getPendingBillsCount()
            ]);

            setStats({
                todaySales: baseStats.todaySales || 0,
                monthlyRevenue: monthly[0]?.total || 0,
                lowStock: baseStats.lowStock || 0,
                pendingBills: pending || 0
            });
            setTopProducts(top || []);
            setRecentTransactions(recent?.slice(0, 5) || []);
            setSalesTrend(trend || []);
        } catch (error: any) {
            console.error("Dashboard Load Error:", error);
            toast.error("Failed to load dashboard data. Please restart the app.");
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-10 text-center text-text-secondary">Loading Dashboard...</div>;

    return (
        <div className="space-y-6 animate-fade-in pb-10 p-6 overflow-auto h-full">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
                    <p className="text-gray-500 text-sm">Welcome back, Admin</p>
                </div>
                <div className="text-sm font-medium text-gray-600 bg-white px-3 py-1 rounded shadow-sm border border-border-color">
                    {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                    title="Today's Sales"
                    value={`₹${stats.todaySales.toLocaleString()}`}
                    icon={BadgeIndianRupee}
                    colorClass="text-indigo-600 bg-indigo-50"
                    trend="+12% from yesterday"
                    trendUp={true}
                />
                <StatsCard
                    title="Monthly Revenue"
                    value={`₹${(stats.monthlyRevenue || 0).toLocaleString()}`}
                    icon={TrendingUp}
                    colorClass="text-emerald-600 bg-emerald-50"
                />
                <StatsCard
                    title="Low Stock Items"
                    value={stats.lowStock}
                    icon={AlertTriangle}
                    colorClass="text-rose-600 bg-rose-50"
                    trend="Needs attention"
                    trendUp={false}
                />
                <StatsCard
                    title="Pending Bills"
                    value={stats.pendingBills}
                    icon={FileClock}
                    colorClass="text-amber-600 bg-amber-50"
                />
            </div>

            {/* Chart Section */}
            <div>
                <SalesChart data={salesTrend} />
            </div>

            {/* Bottom Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-96">
                <TopSellingProducts products={topProducts} />
                <RecentTransactions transactions={recentTransactions} />
            </div>
        </div>
    );
}
