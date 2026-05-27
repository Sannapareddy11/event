import { Shield, Zap, Users, Calendar, IndianRupee, BarChart3, Lock, Globe, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { useEffect } from 'react'

const features = [
  {
    icon: 'Users',
    title: 'Multi-Tenant Management',
    description: 'Manage multiple companies and events from a single platform with complete data isolation.',
    benefits: ['Role-based access control', 'Separate databases', 'Custom branding per tenant']
  },
  {
    icon: 'Calendar',
    title: 'Event Planning',
    description: 'Complete event lifecycle management from creation to execution with advanced scheduling tools.',
    benefits: ['Event templates', 'Resource allocation', 'Timeline management']
  },
  {
    icon: 'IndianRupee',
    title: 'Financial Management',
    description: 'Comprehensive budgeting, invoicing, and revenue tracking with detailed financial reports.',
    benefits: ['Budget tracking', 'Invoice generation', 'Revenue analytics']
  },
  {
    icon: 'BarChart3',
    title: 'Analytics & Reporting',
    description: 'Real-time dashboards and detailed reports for data-driven decision making.',
    benefits: ['Custom reports', 'Data visualization', 'Export capabilities']
  },
  {
    icon: 'Lock',
    title: 'Security & Compliance',
    description: 'Enterprise-grade security with data encryption, audit trails, and compliance features.',
    benefits: ['Data encryption', 'Audit logs', 'GDPR compliance']
  },
  {
    icon: 'Globe',
    title: 'Global Scalability',
    description: 'Scale from local events to international operations with multi-currency and timezone support.',
    benefits: ['Multi-currency', 'Timezone support', 'Multi-language']
  }
]

export default function Features() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Platform Features</h1>
          <p className="text-xl text-white/80 mb-8">
            Everything you need to run a world-class event management business
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const IconComponent = eval(feature.icon)
              return (
                <div key={index} className="bg-white rounded-xl p-8 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-6">
                    <IconComponent className="text-primary-700" size={24} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                  <p className="text-gray-600 mb-6">{feature.description}</p>
                  <ul className="space-y-2">
                    {feature.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-center text-sm text-gray-600">
                        <div className="w-1.5 h-1.5 bg-primary-600 rounded-full mr-3"></div>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
