import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: string;
    trendUp?: boolean;
    colorClass?: string; // e.g., "text-blue-600 bg-blue-100"
}

export default function StatsCard({ title, value, icon: Icon, trend, trendUp, colorClass = "text-primary bg-slate-100" }: StatsCardProps) {
    return (
        <div className="card p-4 flex items-start justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
                {trend && (
                    <div className={`flex items-center mt-2 text-xs font-medium ${trendUp ? 'text-green-600' : 'text-red-600'}`}>
                        <span>{trend}</span>
                    </div>
                )}
            </div>
            <div className={`p-3 rounded-lg ${colorClass}`}>
                <Icon className="w-6 h-6" />
            </div>
        </div>
    );
}
