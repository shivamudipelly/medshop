import { useState, useEffect } from 'react';


interface ProductSearchProps {
    onAdd: (product: any) => void;
    value: string;
    onChange: (val: string) => void;
}

export default function ProductSearch({ onAdd, value, onChange }: ProductSearchProps) {
    const [products, setProducts] = useState<any[]>([]);
    const [filtered, setFiltered] = useState<any[]>([]);

    useEffect(() => {
        loadProducts();
    }, []);

    useEffect(() => {
        if (products.length > 0) {
            handleSearch(value);
        }
    }, [products, value]);

    const loadProducts = async () => {
        const data = await window.electronAPI.getMedicines();
        setProducts(data);
        setFiltered(data);
    };

    const handleSearch = (text: string) => {
        const lower = text.toLowerCase();
        setFiltered(products.filter(p =>
            p.name.toLowerCase().includes(lower) ||
            p.generic_name?.toLowerCase().includes(lower)
        ));
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow-sm border border-slate-200">
            <div className="p-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-800 mb-2">Search Products</h3>
                <div className="relative">
                    {/* <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /> */}
                    <input
                        type="text"
                        placeholder="Search medicines..."
                        className="w-full pl-9 pr-4 py-2 border rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-auto p-2 space-y-2">
                {filtered
                    .filter(product => product.total_stock > 0) // Only show products with stock
                    .map(product => {
                        const hasMultiplePrices = product.min_price && product.max_price && product.min_price !== product.max_price;
                        const priceDisplay = hasMultiplePrices
                            ? `₹${product.min_price} - ₹${product.max_price}`
                            : product.max_price
                                ? `₹${product.max_price}`
                                : '-';

                        return (
                            <div key={product.id} className="p-3 border rounded-lg hover:border-primary cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => onAdd(product)}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h4 className="font-bold text-slate-700">{product.name}</h4>
                                        <p className="text-xs text-slate-500">{product.generic_name}</p>
                                    </div>
                                    <span className="text-sm font-bold text-green-600">{priceDisplay}</span>
                                </div>
                                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                                    <span className={product.total_stock < 10 ? 'text-amber-600 font-medium' : ''}>
                                        Stock: {product.total_stock}
                                    </span>
                                    <span>{product.manufacturer}</span>
                                </div>
                            </div>
                        );
                    })}
            </div>
        </div>
    );
}
