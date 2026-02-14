import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import type { Medicine } from '../../types';

interface MedicineFormModalProps {
    onClose: () => void;
    onSuccess: () => void;
    initialData?: Medicine | null; // If provided, we are in EDIT mode
}

export default function MedicineFormModal({ onClose, onSuccess, initialData }: MedicineFormModalProps) {
    const [loading, setLoading] = useState(false);
    const isEditMode = !!initialData;

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        generic_name: '',
        manufacturer: '',
        category: 'Tablet'
    });

    useEffect(() => {
        if (initialData) {
            setFormData({
                name: initialData.name || '',
                generic_name: initialData.generic_name || '',
                manufacturer: initialData.manufacturer || '',
                category: initialData.category || 'Tablet'
            });
        }
    }, [initialData]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.category) {
            toast.error('Name and category are required');
            return;
        }

        setLoading(true);
        try {
            if (isEditMode && initialData) {
                // UPDATE
                await window.electronAPI.updateMedicine(initialData.id, formData);
                toast.success('Medicine updated successfully');
            } else {
                // CREATE
                await window.electronAPI.addMedicine(formData);
                toast.success('Medicine added successfully');
            }
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error('Error saving medicine:', error);
            // Check for duplicate entry error
            if (error.message && error.message.includes('Duplicate entry')) {
                toast.error(`This medicine already exists! "${formData.name}" from "${formData.manufacturer}" is already in the database.`);
            } else {
                toast.error('Failed to save medicine: ' + (error.message || 'Unknown error'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden transform transition-all scale-100">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">{isEditMode ? 'Edit Medicine' : 'Add New Medicine'}</h3>
                        <p className="text-xs text-gray-500">{isEditMode ? 'Update existing details' : 'Register a new product in the system'}</p>
                    </div>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Medicine Name *</label>
                        <input
                            type="text"
                            name="name"
                            required
                            value={formData.name}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm font-medium"
                            placeholder="e.g. Dolo 650"
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Generic Name</label>
                        <input
                            type="text"
                            name="generic_name"
                            value={formData.generic_name}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                            placeholder="e.g. Paracetamol"
                            onChange={handleChange}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Category</label>
                            <select
                                name="category"
                                value={formData.category}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm appearance-none bg-white"
                                onChange={handleChange}
                            >
                                <option>Tablet</option>
                                <option>Syrup</option>
                                <option>Injection</option>
                                <option>Cream</option>
                                <option>Capsule</option>
                                <option>Drops</option>
                                <option>Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase">Manufacturer</label>
                            <input
                                type="text"
                                name="manufacturer"
                                value={formData.manufacturer}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none text-sm"
                                placeholder="e.g. GSK"
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end gap-3 border-t border-gray-50">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
                        <button type="submit" disabled={loading} className="px-6 py-2 text-sm font-bold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-lg shadow-primary/30 transition-all transform active:scale-95 disabled:opacity-70">
                            {loading ? 'Saving...' : isEditMode ? 'Update Details' : 'Create Medicine'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
