import { Star, User } from 'lucide-react'
import { testimonials } from '../../data/mockData'
import SectionHeader from '../common/SectionHeader'
import Avatar from '../common/Avatar'

export default function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-16 bg-white px-4">
      <div className="max-w-7xl mx-auto">
        <SectionHeader eyebrow="Testimonials" title="Trusted by Event Professionals"  className="mb-[20px]"/>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div key={i} className="bg-primary-50 rounded-2xl p-7 border border-primary-100 hover:shadow-md transition-shadow">
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} size={15} className="text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-slate-700 text-sm leading-relaxed mb-6 italic">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                  <User className="text-primary-600" size={20} />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-800">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
