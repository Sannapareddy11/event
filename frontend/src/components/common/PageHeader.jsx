export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between mb-6 rounded-lg border bg-card/50 px-3 py-3 sm:px-4 sm:py-4">
      
      <div>
        
        <h1 className="text-2xl font-black text-slate-800">{title}</h1>
        {subtitle && <p className="text-slate-500 text-sm mt-0.5">{subtitle}</p>}
        
      </div>
      {action}
    </div>
  )
}
