export default function TopSellingProducts({ products }: { products: any[] }) {
    return (
        <div className="card p-6 flex flex-col">
            <h3 className="font-bold text-slate-800 mb-4">Top Selling Products</h3>
            <div className="flex-1 overflow-auto pr-2">
                {products.length === 0 ? (
                    <p className="text-sm text-slate-400">No sales data yet.</p>
                ) : (
                    <ul className="space-y-3">
                        {products.map((prod: any, idx) => (
                            <li key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                    <span className="w-6 h-6 flex items-center justify-center bg-white border border-slate-200 rounded-full text-xs font-bold text-slate-500">
                                        {idx + 1}
                                    </span>
                                    <span className="text-sm font-medium text-slate-700">{prod.name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-600">{prod.total_sold} units</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
