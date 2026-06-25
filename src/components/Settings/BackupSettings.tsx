import { useState, useEffect } from 'react';
import { Download, Upload, Clock, AlertTriangle, CheckCircle, RefreshCcw } from 'lucide-react';
import { toast } from 'sonner';

export default function BackupSettings({ settings }: { settings: any }) {
    const [loading, setLoading] = useState(false);
    const [lastBackup, setLastBackup] = useState<string | null>(null);

    useEffect(() => {
        if (settings?.last_auto_backup) {
            setLastBackup(settings.last_auto_backup);
        }
    }, [settings]);

    const handleBackup = async () => {
        setLoading(true);
        try {
            const result = await window.electronAPI.createBackup();
            if (result.success) {
                toast.success('Backup created successfully!', {
                    description: `Saved to: ${result.filePath}`
                });
            } else if (!result.canceled) {
                toast.error('Backup failed: ' + result.error);
            }
        } catch (error) {
            console.error(error);
            toast.error('An unexpected error occurred during backup');
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async () => {
        if (!confirm('WARNING: restoring a backup will REPLACE all current data. This action cannot be undone. Are you sure?')) {
            return;
        }

        setLoading(true);
        try {
            const result = await window.electronAPI.restoreBackup();
            if (result.success) {
                toast.success('Database restored successfully!', {
                    description: 'The application will now reload.'
                });
                setTimeout(() => window.location.reload(), 2000);
            } else if (!result.canceled) {
                toast.error('Restore failed: ' + result.error);
            }
        } catch (error) {
            console.error(error);
            toast.error('An unexpected error occurred during restore');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-border-color pb-4">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Backup & Restore</h3>
                    <p className="text-sm text-gray-500">Manage your data safety and recovery</p>
                </div>
            </div>

            {/* Auto-Backup Status */}
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-4">
                <div className="p-2 bg-blue-100 rounded-lg shrink-0">
                    <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                    <h4 className="font-semibold text-blue-900">Automated Daily Backups</h4>
                    <p className="text-sm text-blue-700 mt-1">
                        The system automatically backs up your entire database every day to your Documents folder.
                        We keep the last 7 daily backups for you.
                    </p>
                    <div className="flex items-center gap-2 mt-3 text-sm font-medium text-blue-800">
                        {lastBackup ? (
                            <>
                                <CheckCircle className="w-4 h-4" />
                                <span>Last Auto-Backup: {lastBackup}</span>
                            </>
                        ) : (
                            <span>Waiting for first scheduled backup...</span>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Manual Backup */}
                <div className="card p-6 flex flex-col items-center text-center space-y-4">
                    <div className="p-4 bg-indigo-50 rounded-full">
                        <Download className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                        <h4 className="font-semibold text-gray-900">Manual Backup</h4>
                        <p className="text-sm text-gray-500 mt-1">Export your data to a secure file immediately.</p>
                    </div>
                    <button
                        onClick={handleBackup}
                        disabled={loading}
                        className="btn-primary w-full justify-center"
                    >
                        {loading ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        Create Backup Now
                    </button>
                </div>

                {/* Restore */}
                <div className="card p-6 flex flex-col items-center text-center space-y-4 border-orange-200">
                    <div className="p-4 bg-orange-50 rounded-full">
                        <Upload className="w-8 h-8 text-orange-600" />
                    </div>
                    <div>
                        <h4 className="font-semibold text-gray-900">Restore Data</h4>
                        <p className="text-sm text-gray-500 mt-1">Import data from a backup file. <br /><span className="text-orange-600 font-medium">Warning: Overwrites current data.</span></p>
                    </div>
                    <button
                        onClick={handleRestore}
                        disabled={loading}
                        className="btn-secondary w-full justify-center border-orange-200 text-orange-700 hover:bg-orange-50 hover:border-orange-300"
                    >
                        {loading ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        Restore from File
                    </button>
                </div>
            </div>

            <div className="text-xs text-center text-gray-400 mt-8">
                <p>Backups are saved in JSON format. Do not modify backup files manually.</p>
            </div>
        </div>
    );
}
