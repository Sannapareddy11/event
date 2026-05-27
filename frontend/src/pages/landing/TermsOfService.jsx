import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { FileText, Users, Shield, AlertTriangle, CreditCard, RefreshCw } from 'lucide-react'

export default function TermsOfService() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const sections = [
    {
      icon: 'FileText',
      title: 'Acceptance of Terms',
      content: 'By accessing and using EventVerse ERP, you accept and agree to be bound by the terms and provision of this agreement.',
      points: [
        'Binding agreement upon use',
        'Terms may be updated periodically',
        'Continued use constitutes acceptance',
        'Last updated: January 1, 2026'
      ]
    },
    {
      icon: 'Users',
      title: 'User Accounts and Responsibilities',
      content: 'You are responsible for maintaining the confidentiality of your account and for all activities that occur under your account.',
      points: [
        'Account security is your responsibility',
        'Provide accurate information',
        'Notify us of unauthorized use',
        'One account per individual or company'
      ]
    },
    {
      icon: 'Shield',
      title: 'Service Description and Availability',
      content: 'EventVerse ERP provides a multi-tenant event management platform. We strive to maintain high availability but do not guarantee uninterrupted service.',
      points: [
        'Cloud-based SaaS platform',
        '99.9% uptime target',
        'Scheduled maintenance windows',
        'Service level agreements available'
      ]
    },
    {
      icon: 'CreditCard',
      title: 'Payment Terms and Subscriptions',
      content: 'Subscription fees are charged in advance on a monthly or annual basis. All fees are non-refundable except as specified in our refund policy.',
      points: [
        'Monthly and annual billing cycles',
        'Auto-renewal unless cancelled',
        'Secure payment processing',
        '30-day money-back guarantee for annual plans'
      ]
    },
    {
      icon: 'AlertTriangle',
      title: 'Prohibited Uses and Conduct',
      content: 'You may not use our service for illegal activities, spam, harassment, or any purpose that violates applicable laws or regulations.',
      points: [
        'No illegal or harmful activities',
        'No spam or unsolicited communications',
        'Respect intellectual property rights',
        'No reverse engineering or security violations'
      ]
    },
    {
      icon: 'RefreshCw',
      title: 'Termination and Suspension',
      content: 'We may suspend or terminate your account for violations of these terms or for any other reason at our sole discretion.',
      points: [
        'Immediate termination for violations',
        '30-day notice for non-payment',
        'Data export upon termination',
        'Final billing upon cancellation'
      ]
    }
  ]

  const getIcon = (iconName) => {
    const icons = {
      FileText, Users, Shield, AlertTriangle, CreditCard, RefreshCw
    }
    return icons[iconName] || FileText
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <FileText size={48} className="text-primary-300" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Terms of Service</h1>
          <p className="text-xl text-white/80 mb-8">
            The rules and guidelines for using EventVerse ERP platform and services.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/">
              <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
                Back to Home
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="outline" className="bg-white text-primary-800 hover:bg-primary-50">
                Privacy Policy
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Content Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 mb-8">
            <div className="prose prose-lg max-w-none">
              <p className="text-gray-600 leading-relaxed mb-6">
                <strong>Last updated:</strong> January 1, 2026
              </p>
              <p className="text-gray-600 leading-relaxed mb-8">
                These Terms of Service ("Terms") govern your use of EventVerse ERP, a multi-tenant event management platform provided by Ultrakey IT Solutions ("Company," "we," "our," or "us").
              </p>
            </div>
          </div>

          {sections.map((section, index) => {
            const IconComponent = getIcon(section.icon)
            return (
              <div key={index} className="bg-white rounded-xl shadow-sm p-8 mb-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <IconComponent className="text-primary-700" size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">{section.title}</h3>
                    <p className="text-gray-600 leading-relaxed mb-4">{section.content}</p>
                    <ul className="space-y-2">
                      {section.points.map((point, pointIndex) => (
                        <li key={pointIndex} className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-primary-500 mt-2 flex-shrink-0"></div>
                          <span className="text-gray-600">{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )
          })}

          {/* Legal Disclaimer */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 mt-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Legal Disclaimer</h3>
            <p className="text-gray-600 mb-4">
              This agreement is governed by the laws of India. Any disputes arising from these terms shall be resolved through arbitration in Hyderabad, India.
            </p>
            <p className="text-gray-600">
              If you have any questions about these Terms of Service, please contact our legal team at legal@ultrakeyit.com
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
