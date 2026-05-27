const statusMap = {
  Active:     'bg-green-100 text-green-800',
  Inactive:   'bg-slate-100 text-slate-600',
  Suspended:  'bg-red-100 text-red-800',
  Upcoming:   'bg-blue-100 text-blue-800',
  Completed:  'bg-green-100 text-green-800',
  Failed:     'bg-red-100 text-red-800',
  Success:    'bg-green-100 text-green-800',
  Enterprise: 'bg-violet-100 text-violet-800',
  Growth:     'bg-amber-100 text-amber-800',
  Starter:    'bg-slate-100 text-slate-600',
  Corporate:  'bg-slate-100 text-slate-600',
  Wedding:    'bg-pink-100 text-pink-800',
  Conference: 'bg-indigo-100 text-indigo-800',
  Launch:     'bg-orange-100 text-orange-800',
  Social:     'bg-teal-100 text-teal-800',
}

export default function Badge({ status }) {
  const cls = statusMap[status] || 'bg-slate-100 text-slate-600'
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {status}
    </span>
  )
}
