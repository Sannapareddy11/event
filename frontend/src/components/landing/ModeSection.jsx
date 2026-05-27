import { Zap, Shield, Users, Globe, Clock, Target } from 'lucide-react'
import SectionHeader from '../common/SectionHeader'

const modes = [
  {
    icon: 'Zap',
    title: 'Lightning Fast',
    description: 'Experience blazing-fast performance with optimized loading times and smooth interactions.',
    features: ['Sub-second response times', 'Optimized database queries', 'CDN delivery', 'Progressive loading']
  },
  {
    icon: 'Shield',
    title: 'Ultra Secure',
    description: 'Bank-level security with end-to-end encryption and compliance certifications.',
    features: ['256-bit encryption', 'SOC 2 Type II certified', 'GDPR compliant', 'Regular security audits']
  },
  {
    icon: 'Users',
    title: 'Multi-Tenant',
    description: 'Serve multiple clients from a single platform with complete data isolation.',
    features: ['Separate databases', 'Role-based access', 'Custom branding', 'White-label options']
  },
  {
    icon: 'Globe',
    title: 'Global Scale',
    description: 'Deploy worldwide with multi-currency support and timezone-aware scheduling.',
    features: ['Multi-currency support', 'Timezone handling', 'Multi-language', 'Global CDN']
  },
  {
    icon: 'Clock',
    title: '24/7 Support',
    description: 'Round-the-clock assistance with dedicated support teams and instant help.',
    features: ['Live chat support', 'Email ticketing', 'Phone support', 'Knowledge base']
  },
  {
    icon: 'Target',
    title: 'Goal Oriented',
    description: 'Built specifically for event management companies with industry-focused features.',
    features: ['Event templates', 'Budget tracking', 'Vendor management', 'Client portals']
  }
]

export default function ModeSection() {
  return (
    <section className="py-16 bg-gray-50 px-4">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="Operating Modes"
          title={<>Designed for<br className="hidden lg:block" />Every Event Scenario</>}
          subtitle="Six powerful modes to handle all your event management needs"
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {modes.map((mode, index) => {
            const IconComponent = eval(mode.icon)
            return (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center mb-6 group-hover:from-primary-600 group-hover:to-primary-700 transition-all duration-300">
                  <IconComponent className="text-primary-700 group-hover:text-white" size={32} />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{mode.title}</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">{mode.description}</p>
                
                <ul className="space-y-3">
                  {mode.features.map((feature, i) => (
                    <li key={i} className="flex items-center text-sm text-gray-700">
                      <div className="w-2 h-2 bg-primary-600 rounded-full mr-3"></div>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
