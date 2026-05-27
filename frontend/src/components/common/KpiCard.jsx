import * as Icons from 'lucide-react'

export default function KpiCard({ label, value, change, positive, icon }) {
  const LucideIcon = Icons[icon] || Icons.BarChart2
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm text-slate-500 font-medium">{label}</span>
        <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
          <LucideIcon size={17} className="text-primary-700" />
        </div>
      </div>
      <div className="text-3xl font-black text-slate-800 mb-1">{value}</div>
      {change && (
        <div className={`text-xs font-medium ${positive ? 'text-green-600' : 'text-red-500'}`}>
          {change}
        </div>
      )}
    </div>
  )
}
