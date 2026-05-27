import SectionHeader from '../common/SectionHeader'

const steps = [
  { step: '01', title: 'Create Your Tenant', desc: 'Register your company on EventVerse. Set up your profile, branding, and subscription plan in minutes.' },
  { step: '02', title: 'Invite Your Team',   desc: 'Add admins, event managers, and accountants with role-based permissions. Everyone gets the right access.' },
  { step: '03', title: 'Manage & Scale',     desc: 'Create events, track finances, manage vendors. Scale from 1 event to 1000+ with the same platform.' },
]

export default function HowItWorks() {
  return (
    <section className="py-16 bg-white px-4">
      <div className="max-w-7xl mx-auto">
        <SectionHeader eyebrow="How It Works" title="Up and Running in 3 Simple Steps" className="mb-[20px]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {steps.map((s, i) => (
            <div key={i} className="text-center px-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-700 to-primary-500 text-white font-black text-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary-200">
                {s.step}
              </div>
              <h3 className="font-bold text-xl text-slate-800 mb-3">{s.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
