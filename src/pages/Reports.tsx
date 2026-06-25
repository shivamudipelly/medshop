import { useState, useEffect } from 'react';
import { Download, Printer, Calendar, Loader } from 'lucide-react';
import SalesChart from '../components/Dashboard/SalesChart'; // Reuse
import { exportToPDF } from '../utils/exportUtils';
import { generateReceipt } from '../utils/receiptGenerator';
import { toast } from 'sonner';

import PrintPreviewModal from '../components/Modals/PrintPreviewModal';
import type { SaleDetails } from '../types';

export default function Reports() {
    const [activeTab, setActiveTab] = useState('sales'); // sales, inventory, profit
    const [dateRange, setDateRange] = useState({ start: new Date().toISOString().split('T')[0], end: new Date().toISOString().split('T')[0] });

    // Data States
    const [salesData, setSalesData] = useState<any[]>([]);
    const [salesTrend, setSalesTrend] = useState<any[]>([]);

    const [inventoryData, setInventoryData] = useState<any>(null);
    const [profitData, setProfitData] = useState<any>(null);

    const [loading, setLoading] = useState(false);
    const [printingId, setPrintingId] = useState<number | null>(null);

    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SaleDetails | null>(null);

    useEffect(() => {
        if (activeTab === 'sales') loadSales();
        if (activeTab === 'inventory') loadInventory();
        if (activeTab === 'profit') loadProfit();

        // Subscribe to real-time updates
        const unsubscribe = window.electronAPI.onDataUpdate((type) => {
            if (activeTab === 'sales' && type === 'sales') loadSales();
            if (activeTab === 'inventory' && type === 'inventory') loadInventory();
            if (activeTab === 'profit' && type === 'sales') loadProfit();
        });

        return () => unsubscribe();
    }, [activeTab, dateRange]);

    const handlePrintClick = async (saleId: number) => {
        setPrintingId(saleId);
        try {
            const saleDetails = await window.electronAPI.getSaleDetails(saleId);
            if (saleDetails) {
                setSelectedSale(saleDetails);
                setIsModalOpen(true);
            } else {
                toast.error("Failed to load sale details");
            }
        } catch (error) {
            console.error("Print error:", error);
            toast.error("Failed to generate receipt");
        } finally {
            setPrintingId(null);
        }
    };

    const handleConfirmPrint = async (updatedDetails: { customer_name: string; customer_phone: string }) => {
        if (!selectedSale) return;

        try {
            await window.electronAPI.updateSaleCustomer(selectedSale.id, updatedDetails.customer_name, updatedDetails.customer_phone);

            const settings = await window.electronAPI.getSettings();

            const finalSaleDetails = {
                ...selectedSale,
                customer_name: updatedDetails.customer_name,
                customer_phone: updatedDetails.customer_phone
            };

            generateReceipt(finalSaleDetails, settings);
            toast.success("Receipt generated & details updated");
            setIsModalOpen(false);
        } catch (error: any) {
            console.error("Print error:", error);
            toast.error("Failed to update/generate receipt");
        }
    };

    const loadSales = async () => {
        setLoading(true);
        try {
            const data = await window.electronAPI.getSalesByDateRange(dateRange.start, dateRange.end);
            setSalesData(data || []);

            // Process data for chart: Group by date
            const trendMap = new Map();
            data.forEach((sale: any) => {
                const date = new Date(sale.sale_date).toISOString().split('T')[0];
                trendMap.set(date, (trendMap.get(date) || 0) + parseFloat(sale.total_amount));
            });

            // Fill missing dates in range if needed, for now just show active days
            const trend = Array.from(trendMap.entries()).map(([date, total]) => ({ date, total })).sort((a, b) => a.date.localeCompare(b.date));
            setSalesTrend(trend);

        } catch (error) {
            console.error("Failed to load sales report:", error);
        } finally {
            setLoading(false);
        }
    };

    const loadInventory = async () => {
        setLoading(true);
        try {
            const data = await window.electronAPI.getInventoryReport();
            setInventoryData(data);
        } catch (error) {
            console.error("Failed to load inventory report:", error);
        } finally {
            setLoading(false);
        }
    };

    const loadProfit = async () => {
        setLoading(true);
        try {
            const data = await window.electronAPI.getProfitReport(dateRange.start, dateRange.end);
            setProfitData(data);
        } catch (error) {
            console.error("Failed to load profit report:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = () => {
        if (activeTab === 'sales') {
            const rows = salesData.map(s => [
                s.id,
                new Date(s.sale_date).toLocaleDateString(),
                s.customer_name || 'Walk-in',
                s.item_count,
                `₹${s.total_amount}`
            ]);
            exportToPDF(`Sales Report (${dateRange.start} to ${dateRange.end})`, ['ID', 'Date', 'Customer', 'Items', 'Amount'], rows);
        } else if (activeTab === 'inventory' && inventoryData) {
            const rows = inventoryData.lowStock.map((i: any) => [
                i.name,
                i.batch_number,
                i.quantity,
                i.rack_location || 'N/A'
            ]);
            exportToPDF(`Low Stock Report`, ['Medicine', 'Batch', 'Qty', 'Location'], rows);
        }
    };

    const totalSales = salesData.reduce((sum, item) => sum + parseFloat(item.total_amount), 0);

    return (
        <div className="space-y-6 p-6 overflow-auto h-full">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Reports & Analytics</h2>
                    <p className="text-slate-500">View sales, inventory, and profit reports</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={handleExport} className="btn-primary flex items-center gap-2">
                        <Download className="w-4 h-4" /> Export PDF
                    </button>
                    {/* Bulk print button removed/kept as is? Removing generic print button as requested feature is per-transaction */}
                </div>
            </header>

            {/* Controls */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-2">
                    {['sales', 'inventory', 'profit'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-md font-medium capitalize transition-colors ${activeTab === tab
                                ? "bg-slate-800 text-white"
                                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {(activeTab === 'sales' || activeTab === 'profit') && (
                    <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <input
                            type="date"
                            value={dateRange.start}
                            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                            className="p-2 border rounded text-sm"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                            type="date"
                            value={dateRange.end}
                            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                            className="p-2 border rounded text-sm"
                        />
                        <button onClick={activeTab === 'sales' ? loadSales : loadProfit} className="btn-secondary text-sm">Apply</button>
                    </div>
                )}
            </div>

            {/* Content */}
            {activeTab === 'sales' && (
                <div className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Total Revenue</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">₹{totalSales.toLocaleString()}</p>
                            <p className="text-xs text-green-600 mt-1">{salesData.length} transactions</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Average Bill Value</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">
                                ₹{(salesData.length ? totalSales / salesData.length : 0).toFixed(2)}
                            </p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Total Items Sold</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">
                                {salesData.reduce((sum, item) => sum + (item.item_count || 0), 0)}
                            </p>
                        </div>
                    </div>

                    {/* Sales Chart */}
                    <SalesChart data={salesTrend} />

                    {/* Table */}
                    <div className="card overflow-hidden">
                        <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Receipt #</th>
                                        <th>Date</th>
                                        <th>Customer</th>
                                        <th>Items</th>
                                        <th>Amount</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr><td colSpan={6} className="text-center py-8">Loading...</td></tr>
                                    ) : salesData.map(sale => (
                                        <tr key={sale.id}>
                                            <td className="font-mono">#{sale.id}</td>
                                            <td>{new Date(sale.sale_date).toLocaleDateString()} {new Date(sale.sale_date).toLocaleTimeString()}</td>
                                            <td className="font-medium">{sale.customer_name || 'Walk-in'}</td>
                                            <td>{sale.item_count}</td>
                                            <td className="font-bold">₹{sale.total_amount}</td>
                                            <td>
                                                <button
                                                    onClick={() => handlePrintClick(sale.id)}
                                                    disabled={printingId === sale.id}
                                                    className="p-1 hover:bg-slate-100 rounded text-slate-600"
                                                    title="Print Receipt"
                                                >
                                                    {printingId === sale.id ? <Loader className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {!loading && salesData.length === 0 && (
                                        <tr><td colSpan={6} className="text-center py-8 text-slate-400">No sales found in this range.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'inventory' && inventoryData && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Total Batches</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">{inventoryData.summary.total_batches}</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Total Items</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">{inventoryData.summary.total_items}</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Purchase Value</h4>
                            <p className="text-2xl font-bold text-orange-600 mt-1">₹{parseFloat(inventoryData.summary.total_purchase_value).toLocaleString()}</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Sales Value (Est.)</h4>
                            <p className="text-2xl font-bold text-green-600 mt-1">₹{parseFloat(inventoryData.summary.total_sales_value).toLocaleString()}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Low Stock Table */}
                        <div className="card overflow-hidden">
                            <div className="p-4 border-b border-gray-100">
                                <h3 className="font-bold text-slate-800">Low Stock Alert (&lt; 10)</h3>
                            </div>
                            <div className="table-container max-h-[400px]">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Medicine</th>
                                            <th>Batch</th>
                                            <th>Qty</th>
                                            <th>Loc</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {inventoryData.lowStock.map((item: any, i: number) => (
                                            <tr key={i}>
                                                <td className="font-medium">{item.name}</td>
                                                <td className="text-xs text-gray-500">{item.batch_number}</td>
                                                <td className="text-red-600 font-bold">{item.quantity}</td>
                                                <td className="text-xs">{item.rack_location || '-'}</td>
                                            </tr>
                                        ))}
                                        {inventoryData.lowStock.length === 0 && (
                                            <tr><td colSpan={4} className="text-center py-4 text-gray-400">No low stock items.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Expiring Table */}
                        <div className="card overflow-hidden">
                            <div className="p-4 border-b border-gray-100">
                                <h3 className="font-bold text-slate-800">Expiring Soon (&lt; 60 days)</h3>
                            </div>
                            <div className="table-container max-h-[400px]">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Medicine</th>
                                            <th>Expiry</th>
                                            <th>Days</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {inventoryData.expiring.map((item: any, i: number) => (
                                            <tr key={i}>
                                                <td className="font-medium">
                                                    {item.name}
                                                    <span className="block text-xs text-gray-400">{item.batch_number}</span>
                                                </td>
                                                <td>{new Date(item.expiry_date).toLocaleDateString()}</td>
                                                <td className={`${item.days_remaining < 30 ? 'text-red-600' : 'text-orange-500'} font-bold`}>
                                                    {item.days_remaining} days
                                                </td>
                                            </tr>
                                        ))}
                                        {inventoryData.expiring.length === 0 && (
                                            <tr><td colSpan={3} className="text-center py-4 text-gray-400">No expiring items.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'profit' && profitData && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Total Revenue</h4>
                            <p className="text-2xl font-bold text-slate-800 mt-1">₹{parseFloat(profitData.summary.total_revenue || 0).toLocaleString()}</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Cost of Goods</h4>
                            <p className="text-2xl font-bold text-orange-600 mt-1">₹{parseFloat(profitData.summary.total_cogs || 0).toLocaleString()}</p>
                        </div>
                        <div className="card p-4">
                            <h4 className="text-slate-500 text-sm font-medium">Net Profit</h4>
                            <p className="text-2xl font-bold text-green-600 mt-1">₹{parseFloat(profitData.summary.gross_profit || 0).toLocaleString()}</p>
                            <p className="text-xs text-gray-400 mt-1">
                                Margin: {((parseFloat(profitData.summary.gross_profit || 0) / parseFloat(profitData.summary.total_revenue || 1)) * 100).toFixed(1)}%
                            </p>
                        </div>
                    </div>

                    <SalesChart data={profitData.trend} />
                </div>
            )}

            <PrintPreviewModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onPrint={handleConfirmPrint}
                saleDetails={selectedSale}
                loading={false}
            />
        </div>
    );
}
