export default function RecentTransactions({ transactions }: { transactions: any[] }) {
    return (
        <div className="card p-6 lg:col-span-2 flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Recent Transactions</h3>
                <button className="text-sm text-blue-600 font-medium hover:underline">View All</button>
            </div>
            <div className="flex-1 overflow-auto table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Bill ID</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Amount</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.map((tx: any) => (
                            <tr key={tx.id}>
                                <td>#{tx.id}</td>
                                <td className="font-medium text-slate-700">
                                    {tx.customer_name || 'Walk-in'}
                                </td>
                                <td>{tx.item_count || 1} items</td>
                                <td className="font-bold">₹{tx.total_amount}</td>
                                <td>
                                    <span className={`px-2 py-1 text-xs font-bold rounded-full ${tx.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                        {tx.status || 'PAID'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                        {transactions.length === 0 && (
                            <tr>
                                <td colSpan={5} className="text-center py-8 text-slate-400">
                                    No recent transactions found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
