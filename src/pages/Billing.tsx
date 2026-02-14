import { useState, useEffect } from 'react';
import ProductSearch from '../components/Billing/ProductSearch';
import Cart from '../components/Billing/Cart';
import PaymentModal from '../components/Billing/PaymentModal';
import BatchSelectionModal from '../components/Billing/BatchSelectionModal';
import { useScanDetection } from '../hooks/useScanDetection';


export default function Billing() {
    const [cart, setCart] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('billing_cart');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            console.error('Failed to load cart:', e);
            return [];
        }
    });

    const [discount, setDiscount] = useState<number>(() => {
        const saved = localStorage.getItem('billing_discount');
        return saved ? parseFloat(saved) || 0 : 0;
    });

    const [showPayment, setShowPayment] = useState(false);

    // Persistent Modal State
    const [showBatchModal, setShowBatchModal] = useState(() => {
        return localStorage.getItem('billing_showBatchModal') === 'true';
    });

    const [selectedMedicine, setSelectedMedicine] = useState<any>(() => {
        try {
            const saved = localStorage.getItem('billing_selectedMedicine');
            return saved ? JSON.parse(saved) : null;
        } catch { return null; }
    });

    const [availableBatches, setAvailableBatches] = useState<any[]>(() => {
        try {
            const saved = localStorage.getItem('billing_availableBatches');
            return saved ? JSON.parse(saved) : [];
        } catch { return []; }
    });

    const [taxRate, setTaxRate] = useState(5); // Default 5%, will be loaded from settings

    const [productSearchInput, setProductSearchInput] = useState(() => {
        return localStorage.getItem('billing_search_input') || '';
    });

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const data = await window.electronAPI.getSettings();
            // console.log("Loaded Settings:", data); // Debugging
            const settingsObj = data.reduce((acc: any, curr: any) => ({ ...acc, [curr.key_name]: curr.value }), {});

            if (settingsObj.tax_rate !== undefined) {
                const rate = parseFloat(settingsObj.tax_rate);
                setTaxRate(isNaN(rate) ? 0 : rate);
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    };

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        if (cart.length > 0) {
            localStorage.setItem('billing_cart', JSON.stringify(cart));
        } else {
            localStorage.removeItem('billing_cart');
        }
    }, [cart]);

    // Save search input to localStorage whenever it changes
    useEffect(() => {
        if (productSearchInput) {
            localStorage.setItem('billing_search_input', productSearchInput);
        } else {
            localStorage.removeItem('billing_search_input');
        }
    }, [productSearchInput]);

    // Save discount to localStorage whenever it changes
    useEffect(() => {
        if (discount > 0) {
            localStorage.setItem('billing_discount', discount.toString());
        } else {
            localStorage.removeItem('billing_discount');
        }
    }, [discount]);

    // Save selection state when it changes
    useEffect(() => {
        if (showBatchModal) {
            localStorage.setItem('billing_showBatchModal', 'true');
        } else {
            localStorage.removeItem('billing_showBatchModal');
        }
    }, [showBatchModal]);

    useEffect(() => {
        if (selectedMedicine) {
            localStorage.setItem('billing_selectedMedicine', JSON.stringify(selectedMedicine));
        } else {
            localStorage.removeItem('billing_selectedMedicine');
        }
    }, [selectedMedicine]);

    useEffect(() => {
        if (availableBatches.length > 0) {
            localStorage.setItem('billing_availableBatches', JSON.stringify(availableBatches));
        } else {
            localStorage.removeItem('billing_availableBatches');
        }
    }, [availableBatches]);

    const clearSelectionState = () => {
        setShowBatchModal(false);
        setSelectedMedicine(null);
        setAvailableBatches([]);
        // LocalStorage cleanup is handled by useEffects
    };

    const subTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const tax = subTotal * (taxRate / 100); // Use tax rate from settings
    const discountAmount = subTotal * (discount / 100); // Calculate discount from percentage
    const total = subTotal - discountAmount + tax;

    // Scanner Integration
    useScanDetection((barcode) => {
        setProductSearchInput(barcode); // Update search input from scanner
    });

    const addToCart = async (product: any) => {
        // Fetch batches for this medicine
        const batches = await window.electronAPI.getBatches(product.id);

        if (!batches || batches.length === 0) {
            alert('No batches available for this medicine. Please add stock first.');
            return;
        }

        // If only one batch, add directly
        if (batches.length === 1) {
            const batch = batches[0];
            addBatchToCart(product, batch);
        } else {
            // Show batch selection modal
            setSelectedMedicine(product);
            setAvailableBatches(batches);
            setShowBatchModal(true);
        }
    };

    const addBatchToCart = (product: any, batch: any) => {
        setCart(prev => {
            const existing = prev.find(p => p.batchId === batch.id);
            if (existing) {
                return prev.map(p => p.batchId === batch.id ? { ...p, qty: p.qty + 1 } : p);
            }
            return [...prev, {
                id: product.id,
                batchId: batch.id,
                name: product.name,
                batchNumber: batch.batch_number,
                price: batch.selling_price,
                maxQty: batch.quantity,
                qty: 1
            }];
        });
        // Clear selection state after adding
        clearSelectionState();
    };


    const updateQty = (batchId: number, delta: number) => {
        setCart(prev => prev.map(p => {
            if (p.batchId === batchId) {
                const newQty = Math.max(1, Math.min(p.maxQty, p.qty + delta));
                return { ...p, qty: newQty };
            }
            return p;
        }));
    };

    const removeFromCart = (batchId: number) => {
        setCart(prev => prev.filter(p => p.batchId !== batchId));
    };

    const handlePayment = async (paymentData: any) => {
        try {
            const result = await window.electronAPI.createSale({
                customerName: paymentData.customerName || 'Walk-in',
                customerPhone: paymentData.customerPhone || '',
                items: cart.map((item: any) => ({
                    batchId: item.batchId,
                    quantity: item.qty,
                    price: item.price
                })),
                discount: discountAmount,
                tax: tax,
                paymentMode: paymentData.paymentMode || 'CASH'
            });

            if (result.success) {
                alert(`Sale completed! Receipt #${result.saleId}`);
                // Clear cart, discount and search
                setCart([]);
                setDiscount(0);
                setProductSearchInput(''); // Clear search as well
                setShowPayment(false);
                // LocalStorage cleanup is handled by useEffects
            }
        } catch (error) {
            console.error('Payment error:', error);
            alert('Failed to complete sale. Please try again.');
        }
    };

    return (
        <div className="h-full flex gap-4 p-6 overflow-auto">
            <div className="w-1/2 h-full">
                <ProductSearch
                    onAdd={addToCart}
                    value={productSearchInput}
                    onChange={setProductSearchInput}
                />
            </div>
            <div className="w-1/2 h-full">
                <Cart
                    items={cart}
                    onUpdateQty={updateQty}
                    onRemove={removeFromCart}
                    subTotal={subTotal}
                    discount={discount}
                    tax={tax}
                    total={total}
                    setDiscount={setDiscount}
                    onCheckout={() => setShowPayment(true)}
                />
            </div>

            {showBatchModal && selectedMedicine && (
                <BatchSelectionModal
                    medicineName={selectedMedicine.name}
                    batches={availableBatches}
                    onClose={() => setShowBatchModal(false)}
                    onSelect={(batch) => addBatchToCart(selectedMedicine, batch)}
                />
            )}

            {showPayment && (
                <PaymentModal
                    total={total}
                    onClose={() => setShowPayment(false)}
                    onConfirm={handlePayment}
                />
            )}
        </div>
    );
}
