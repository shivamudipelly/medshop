import { useState, useEffect } from 'react';
import { Plus, Upload } from 'lucide-react';
import Papa from 'papaparse';
import InventoryTable from '../components/Inventory/InventoryTable';
import MedicineFormModal from '../components/Inventory/MedicineFormModal';
import AddBatchModal from '../components/Inventory/AddBatchModal';
import { useScanDetection } from '../hooks/useScanDetection';
import { useDebounce } from '../hooks/useDebounce';



export default function Inventory() {
    const [medicines, setMedicines] = useState([]);
    const [filteredMedicines, setFilteredMedicines] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [loading, setLoading] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20; // Show 20 items per page

    // Debounce search for performance
    const debouncedSearch = useDebounce(searchQuery, 300);

    // Modal States
    const [showMedicineModal, setShowMedicineModal] = useState(false);
    const [showBatchModal, setShowBatchModal] = useState(false);
    const [editingMedicine, setEditingMedicine] = useState(null);
    const [batchMedicine, setBatchMedicine] = useState<{ id: number; name: string } | null>(null);

    // Scanner Integration
    useScanDetection((barcode) => {
        setSearchQuery(barcode);
    });

    useEffect(() => {
        loadInventory();

        // Subscribe to real-time updates
        const unsubscribe = window.electronAPI.onDataUpdate((type) => {
            if (type === 'inventory') {
                loadInventory();
            }
        });

        return () => unsubscribe();
    }, []);

    // Filter Logic with debounced search
    useEffect(() => {
        let result = medicines;

        // 1. Search Filter (debounced)
        if (debouncedSearch) {
            const lower = debouncedSearch.toLowerCase();
            result = result.filter((m: any) =>
                m.name.toLowerCase().includes(lower) ||
                m.generic_name?.toLowerCase().includes(lower)
            );
        }

        // 2. Category/Status Filter
        if (activeFilter === 'low') {
            result = result.filter((m: any) => (m.total_stock || 0) < 10);
        } else if (activeFilter === 'expiring') {
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
            result = result.filter((m: any) => m.nearest_expiry && new Date(m.nearest_expiry) < thirtyDaysFromNow);
        }

        setFilteredMedicines(result);
        setCurrentPage(1); // Reset to page 1 when filters change
    }, [debouncedSearch, medicines, activeFilter]);

    const loadInventory = async () => {
        try {
            setLoading(true);
            const data = await window.electronAPI.getMedicines();
            setMedicines(data as any);
        } catch (error) {
            console.error("Failed to load inventory:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (medicine: any) => {
        setEditingMedicine(medicine);
        setShowMedicineModal(true);
    };

    const handleAddBatch = (medicine: any) => {
        setBatchMedicine({ id: medicine.id, name: medicine.name });
        setShowBatchModal(true);
    };

    const handleDelete = async (medicine: any) => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete "${medicine.name}"?\n\nThis will also delete all associated batches and cannot be undone.`
        );

        if (!confirmDelete) return;

        try {
            await window.electronAPI.deleteMedicine(medicine.id);
            loadInventory();
        } catch (error: any) {
            console.error('Error deleting medicine:', error);
            alert('Failed to delete medicine: ' + (error.message || 'Unknown error'));
        }
    };

    const handleCloseModals = () => {
        setShowMedicineModal(false);
        setShowBatchModal(false);
        setEditingMedicine(null);
        setBatchMedicine(null);
    };

    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.csv';

        input.onchange = async (e: any) => {
            const file = e.target.files?.[0];
            if (!file) return;

            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: async (results) => {
                    const requiredColumns = ['name', 'category'];
                    const columns = results.meta.fields || [];
                    const missingColumns = requiredColumns.filter(col => !columns.includes(col));

                    if (missingColumns.length > 0) {
                        alert(`Missing required columns: ${missingColumns.join(', ')}`);
                        return;
                    }

                    let successCount = 0;
                    let errorCount = 0;
                    const errors: string[] = [];

                    for (let i = 0; i < results.data.length; i++) {
                        const row: any = results.data[i];
                        if (!row.name || !row.category) {
                            errors.push(`Row ${i + 1}: Missing required fields`);
                            errorCount++;
                            continue;
                        }

                        try {
                            await window.electronAPI.addMedicine({
                                name: row.name.trim(),
                                generic_name: row.generic_name?.trim() || '',
                                manufacturer: row.manufacturer?.trim() || '',
                                category: row.category?.trim() || 'Tablet'
                            });
                            successCount++;
                        } catch (err: any) {
                            if (err.message && err.message.includes('Duplicate entry')) {
                                errors.push(`Row ${i + 1}: Medicine "${row.name}" from "${row.manufacturer}" already exists (skipped)`);
                            } else {
                                errors.push(`Row ${i + 1}: ${err.message || 'Failed to import'}`);
                            }
                            errorCount++;
                        }
                    }

                    alert(
                        `Import Complete!\n\nSuccessfully imported: ${successCount}\nFailed: ${errorCount}\n\n${errors.length > 0 ? `First 5 errors:\n${errors.slice(0, 5).join('\n')}` : ''}`
                    );
                    loadInventory();
                },
            });
        };

        input.click();
    };

    return (
        <div className="flex flex-col h-screen gap-4 animate-fade-in p-4"
        >
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Inventory</h2>
                    <p className="text-sm text-gray-500">Manage medicine stock and batches</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => setShowMedicineModal(true)} className="btn-primary flex items-center gap-2 shadow-lg shadow-indigo-200">
                        <Plus className="w-4 h-4" /> Add Medicine
                    </button>
                    <button onClick={handleImport} className="btn-secondary flex items-center gap-2 bg-white border border-gray-200 shadow-sm hover:bg-gray-50">
                        <Upload className="w-4 h-4 text-gray-600" /> Import
                    </button>
                </div>
            </div>

            {/* Controls & Search */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-border-color flex flex-col md:flex-row gap-4 items-center justify-between flex-shrink-0">

                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                    {/* <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" /> */}
                    <input
                        type="text"
                        placeholder="Search by name, generic..."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-border-color rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Filter Tabs */}
                <div className="flex p-1 bg-gray-100 rounded-lg">
                    {['all', 'low', 'expiring'].map((filter) => (
                        <button
                            key={filter}
                            onClick={() => setActiveFilter(filter)}
                            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeFilter === filter
                                ? 'bg-white text-gray-800 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                                } capitalize`}
                        >
                            {filter === 'all' ? 'All Items' : filter === 'low' ? 'Low Stock' : 'Expiring Soon'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Data Table Area */}
            <div className="flex-1 bg-white rounded-xl shadow-sm border border-border-color overflow-hidden flex flex-col">
                {loading ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                            <p className="mt-4 text-gray-500">Loading inventory...</p>
                        </div>
                    </div>
                ) : (
                    <>
                        <InventoryTable
                            medicines={filteredMedicines.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)}
                            onEdit={handleEdit}
                            onAddBatch={handleAddBatch}
                            onDelete={handleDelete}
                        />

                        {/* Pagination Controls */}
                        {filteredMedicines.length > itemsPerPage && (
                            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div className="text-sm text-gray-600">
                                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredMedicines.length)} of {filteredMedicines.length} medicines
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Previous
                                    </button>
                                    <div className="flex items-center gap-1">
                                        {Array.from({ length: Math.ceil(filteredMedicines.length / itemsPerPage) }, (_, i) => i + 1)
                                            .filter(page => {
                                                // Show first, last, current, and pages around current
                                                const totalPages = Math.ceil(filteredMedicines.length / itemsPerPage);
                                                return page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1;
                                            })
                                            .map((page, idx, arr) => (
                                                <div key={page} className="flex items-center">
                                                    {idx > 0 && arr[idx - 1] !== page - 1 && (
                                                        <span className="px-2 text-gray-400">...</span>
                                                    )}
                                                    <button
                                                        onClick={() => setCurrentPage(page)}
                                                        className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${currentPage === page
                                                            ? 'bg-primary text-white'
                                                            : 'border border-gray-200 hover:bg-white'
                                                            }`}
                                                    >
                                                        {page}
                                                    </button>
                                                </div>
                                            ))}
                                    </div>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(Math.ceil(filteredMedicines.length / itemsPerPage), prev + 1))}
                                        disabled={currentPage === Math.ceil(filteredMedicines.length / itemsPerPage)}
                                        className="px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Simple Stats Footer */}
            <div className="flex gap-4 text-xs text-gray-400 px-2 pb-2 flex-shrink-0">
                <span>Total Items: <b>{medicines.length}</b></span>
                <span>•</span>
                <span>Low Stock: <b>{medicines.filter((m: any) => (m.total_stock || 0) < 10).length}</b></span>
            </div>

            {/* Modals */}
            {showMedicineModal && (
                <MedicineFormModal
                    onClose={handleCloseModals}
                    onSuccess={() => {
                        loadInventory();
                        handleCloseModals();
                    }}
                    initialData={editingMedicine}
                />
            )}

            {showBatchModal && batchMedicine && (
                <AddBatchModal
                    medicineId={batchMedicine.id}
                    medicineName={batchMedicine.name}
                    onClose={handleCloseModals}
                    onSuccess={() => {
                        loadInventory();
                        handleCloseModals();
                    }}
                />
            )}
        </div>
    );
}
