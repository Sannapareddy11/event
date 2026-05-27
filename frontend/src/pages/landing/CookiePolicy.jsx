import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { Cookie, Settings, Shield, BarChart3, Target, Info } from 'lucide-react'

export default function CookiePolicy() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const cookieTypes = [
    {
      icon: 'Settings',
      title: 'Essential Cookies',
      required: true,
      content: 'These cookies are necessary for the website to function and cannot be switched off in our systems.',
      points: [
        'Authentication and session management',
        'Security and fraud prevention',
        'Shopping cart and checkout process',
        'Load balancing and service availability'
      ],
      duration: 'Session to 1 year'
    },
    {
      icon: 'BarChart3',
      title: 'Analytics Cookies',
      required: false,
      content: 'These cookies help us understand how visitors interact with our website by collecting and reporting information anonymously.',
      points: [
        'Google Analytics integration',
        'User behavior tracking',
        'Page performance metrics',
        'Conversion and goal tracking'
      ],
      duration: '30 days to 2 years'
    },
    {
      icon: 'Target',
      title: 'Marketing Cookies',
      required: false,
      content: 'These cookies are used to track visitors across websites to display relevant advertisements based on your interests.',
      points: [
        'Personalized advertising',
        'Retargeting campaigns',
        'Social media integration',
        'Cross-site tracking'
      ],
      duration: '30 days to 1 year'
    },
    {
      icon: 'Info',
      title: 'Preference Cookies',
      required: false,
      content: 'These cookies allow our website to remember choices you make and provide enhanced, more personal features.',
      points: [
        'Language preferences',
        'Theme and display settings',
        'Remembered login information',
        'Customized content delivery'
      ],
      duration: '1 year'
    }
  ]

  const getIcon = (iconName) => {
    const icons = {
      Cookie, Settings, Shield, BarChart3, Target, Info
    }
    return icons[iconName] || Cookie
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center mb-6">
            <Cookie size={48} className="text-primary-300" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Cookie Policy</h1>
          <p className="text-xl text-white/80 mb-8">
            Learn how we use cookies and similar technologies to enhance your experience.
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
                EventVerse ERP uses cookies and similar technologies to provide, secure, and improve our services. This Cookie Policy explains what cookies are, how we use them, and your choices regarding their use.
              </p>
            </div>
          </div>

          {/* What are Cookies */}
          <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <Cookie className="text-primary-700" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">What Are Cookies?</h3>
                <p className="text-gray-600 leading-relaxed mb-4">
                  Cookies are small text files stored on your device when you visit a website. They help the website remember information about your visit, which can make it easier to visit the site again and make the site more useful to you.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-2">Session Cookies</h4>
                    <p className="text-sm text-gray-600">Temporary cookies deleted when you close your browser</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-900 mb-2">Persistent Cookies</h4>
                    <p className="text-sm text-gray-600">Cookies that remain on your device for a set period</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cookie Types */}
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Types of Cookies We Use</h3>
          {cookieTypes.map((cookieType, index) => {
            const IconComponent = getIcon(cookieType.icon)
            return (
              <div key={index} className="bg-white rounded-xl shadow-sm p-8 mb-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <IconComponent className="text-primary-700" size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-bold text-gray-900">{cookieType.title}</h3>
                      <div className="flex items-center gap-2">
                        {cookieType.required && (
                          <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                            Required
                          </span>
                        )}
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                          {cookieType.duration}
                        </span>
                      </div>
                    </div>
                    <p className="text-gray-600 leading-relaxed mb-4">{cookieType.content}</p>
                    <ul className="space-y-2">
                      {cookieType.points.map((point, pointIndex) => (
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

          {/* Managing Cookies */}
          <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                <Shield className="text-primary-700" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Managing Your Cookie Preferences</h3>
                <p className="text-gray-600 leading-relaxed mb-4">
                  You can control and/or delete cookies as you wish. You can delete all cookies that are already on your computer and you can set most browsers to prevent them from being placed.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900">Browser Settings</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>• Chrome: Settings → Privacy → Cookies</li>
                      <li>• Firefox: Options → Privacy & Security → Cookies</li>
                      <li>• Safari: Preferences → Privacy → Cookies</li>
                      <li>• Edge: Settings → Privacy → Cookies</li>
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900">Your Choices</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>• Accept all cookies</li>
                      <li>• Accept only essential cookies</li>
                      <li>• Reject all non-essential cookies</li>
                      <li>• Manage third-party cookies</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Section */}
          <div className="bg-primary-50 rounded-xl p-8 mt-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Questions About Cookies?</h3>
            <p className="text-gray-600 mb-6">
              If you have any questions about our use of cookies, please contact us:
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
