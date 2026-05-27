import { Shield, Lock, Key, Eye, Database, Server, CheckCircle, AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { useEffect } from 'react'

const securityFeatures = [
  {
    icon: 'Lock',
    title: 'Data Encryption',
    description: 'All data is encrypted at rest and in transit using industry-standard AES-256 encryption.',
    details: ['AES-256 encryption', 'TLS 1.3 for data in transit', 'Encrypted backups', 'Key rotation policies']
  },
  {
    icon: 'Key',
    title: 'Access Control',
    description: 'Granular permission system with role-based access control and multi-factor authentication.',
    details: ['Role-based permissions', 'Multi-factor authentication', 'Session management', 'Access logs']
  },
  {
    icon: 'Database',
    title: 'Data Protection',
    description: 'Comprehensive data protection measures including regular backups and disaster recovery.',
    details: ['Automated daily backups', 'Geo-redundant storage', 'Point-in-time recovery', 'Data retention policies']
  },
  {
    icon: 'Server',
    title: 'Infrastructure Security',
    description: 'Enterprise-grade infrastructure with continuous monitoring and threat detection.',
    details: ['24/7 security monitoring', 'DDoS protection', 'Intrusion detection', 'Vulnerability scanning']
  }
]

const complianceStandards = [
  { name: 'GDPR', description: 'General Data Protection Regulation compliant', status: 'compliant' },
  { name: 'SOC 2', description: 'Service Organization Control 2 Type II certified', status: 'compliant' },
  { name: 'ISO 27001', description: 'Information Security Management System', status: 'compliant' },
  { name: 'HIPAA', description: 'Health Insurance Portability and Accountability Act', status: 'in-progress' }
]

export default function Security() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <Shield size={48} className="text-primary-300" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Security & Compliance</h1>
          <p className="text-xl text-white/80 mb-8">
            Enterprise-grade security to protect your data and ensure regulatory compliance
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Security Features */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Security Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {securityFeatures.map((feature, index) => {
              const IconComponent = eval(feature.icon)
              return (
                <div key={index} className="bg-white rounded-xl p-8 shadow-lg">
                  <div className="flex items-center mb-6">
                    <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mr-4">
                      <IconComponent className="text-primary-700" size={24} />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{feature.title}</h3>
                  </div>
                  <p className="text-gray-600 mb-6">{feature.description}</p>
                  <ul className="space-y-2">
                    {feature.details.map((detail, i) => (
                      <li key={i} className="flex items-center text-sm text-gray-600">
                        <CheckCircle className="text-green-500 mr-3" size={16} />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Compliance Standards */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Compliance Standards</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {complianceStandards.map((standard, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-6 text-center">
                <div className="flex items-center justify-center mb-4">
                  {standard.status === 'compliant' ? (
                    <CheckCircle className="text-green-500" size={32} />
                  ) : (
                    <AlertTriangle className="text-yellow-500" size={32} />
                  )}
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{standard.name}</h3>
                <p className="text-sm text-gray-600">{standard.description}</p>
                <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-medium ${
                  standard.status === 'compliant' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {standard.status === 'compliant' ? 'Compliant' : 'In Progress'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Best Practices */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Security Best Practices</h2>
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-bold text-gray-900 mb-4">For Administrators</h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <Eye className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Regular security audits and penetration testing</span>
                  </li>
                  <li className="flex items-start">
                    <Eye className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Employee security training programs</span>
                  </li>
                  <li className="flex items-start">
                    <Eye className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Incident response planning</span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-4">For Users</h3>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <Key className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Strong, unique passwords</span>
                  </li>
                  <li className="flex items-start">
                    <Key className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Enable multi-factor authentication</span>
                  </li>
                  <li className="flex items-start">
                    <Key className="text-primary-600 mr-3 mt-1" size={16} />
                    <span className="text-gray-700">Regular security awareness training</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
