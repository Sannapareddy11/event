import * as Icons from 'lucide-react'
import { landingFeatures } from '../../data/mockData'
import SectionHeader from '../common/SectionHeader'

export default function FeaturesSection() {
  return (
    <section id="features" className="py-10 bg-primary-50 px-4">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="Platform Capabilities"
          title={<>Everything You Need to Run a<br className="hidden lg:block" /> World-Class Event Business</>}
          subtitle="One platform. Every feature. Zero compromises."
          className="mb-[20px]"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {landingFeatures.map((f, i) => {
            const LucideIcon = Icons[f.icon] || Icons.Star
            return (
              <div
                key={i}
                className="bg-white rounded-2xl p-7 border border-slate-200 hover:border-primary-400 hover:-translate-y-1 hover:shadow-xl transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-5 group-hover:bg-primary-700 transition-colors duration-300">
                  <LucideIcon size={22} className="text-primary-700 group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-primary-600 font-medium text-sm mb-3">{f.subtitle}</p>
                <p className="text-gray-600 leading-relaxed">{f.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
