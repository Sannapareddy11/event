import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { Shield, Eye, Lock, Database, UserCheck, Globe } from 'lucide-react'

export default function PrivacyPolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const sections = [
    {
      icon: 'Shield',
      title: 'Information We Collect',
      content: 'We collect information you provide directly to us, such as when you create an account, use our services, or contact us for support. This includes personal information like name, email address, phone number, and company details.',
      points: [
        'Account information (name, email, phone, company)',
        'Usage data and analytics',
        'Event management data',
        'Communication preferences'
      ]
    },
    {
      icon: 'Lock',
      title: 'How We Use Your Information',
      content: 'We use the information we collect to provide, maintain, and improve our services, process transactions, communicate with you, and personalize your experience.',
      points: [
        'Service delivery and support',
        'Account management',
        'Security and fraud prevention',
        'Legal compliance'
      ]
    },
    {
      icon: 'Database',
      title: 'Data Storage and Security',
      content: 'We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.',
      points: [
        'AES-256 encryption for data at rest',
        'TLS 1.3 for data in transit',
        'Regular security audits',
        'Access controls and authentication'
      ]
    },
    {
      icon: 'UserCheck',
      title: 'Your Rights and Choices',
      content: 'You have the right to access, update, or delete your personal information. You can also opt out of marketing communications and manage your privacy settings.',
      points: [
        'Access and correction rights',
        'Data deletion requests',
        'Marketing preferences',
        'Data portability'
      ]
    },
    {
      icon: 'Globe',
      title: 'International Data Transfers',
      content: 'Your information may be transferred to and processed in countries other than your own. We ensure appropriate safeguards are in place for such transfers.',
      points: [
        'Adequacy decisions',
        'Standard contractual clauses',
        'Binding corporate rules',
        'GDPR compliance measures'
      ]
    },
    {
      icon: 'Eye',
      title: 'Cookies and Tracking',
      content: 'We use cookies and similar technologies to enhance your experience, analyze usage, and personalize content. You can control cookie preferences through your browser settings.',
      points: [
        'Essential cookies for functionality',
        'Analytics cookies for insights',
        'Marketing cookies for personalization',
        'Preference management options'
      ]
    }
  ]

  const getIcon = (iconName) => {
    const icons = {
      Shield, Eye, Lock, Database, UserCheck, Globe
    }
    return icons[iconName] || Shield
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <Shield size={48} className="text-primary-300" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Privacy Policy</h1>
          <p className="text-xl text-white/80 mb-8">
            Your privacy is important to us. Learn how we collect, use, and protect your information.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/">
              <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
                Back to Home
              </Button>
            </Link>
            <Link to="/terms">
              <Button variant="outline" className="bg-white text-primary-800 hover:bg-primary-50">
                Terms of Service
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
                EventVerse ERP ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our event management platform.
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

          {/* Contact Section */}
          <div className="bg-primary-50 rounded-xl p-8 mt-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Questions About Privacy?</h3>
            <p className="text-gray-600 mb-6">
              If you have any questions about this Privacy Policy or how we handle your data, please contact us:
            </p>
            <div className="space-y-2 text-gray-600">
              <p><strong>Email:</strong> privacy@ultrakeyit.com</p>
              <p><strong>Phone:</strong> +91 63004 40316</p>
              <p><strong>Address:</strong> Flat No: 204, 2nd Floor, Cyber Residency, Hyderabad</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
