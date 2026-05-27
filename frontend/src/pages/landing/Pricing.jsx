import { Check, X, Star, Users, Zap, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { subscriptionAPI } from '@/lib/api'
import { formatINR } from '@/lib/utils'

export default function Pricing() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    window.scrollTo(0, 0);
    
    const fetchPlans = async () => {
      try {
        const data = await subscriptionAPI.getPlans()
        // Filter only active plans
        const activePlans = data.filter(plan => plan.status === 'active')
        setPlans(activePlans)
      } catch (error) {
        console.error('Error fetching plans:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPlans()
  }, [])

  // Helper to parse features string into array
  const parseFeatures = (features) => {
    if (!features) return []
    // If features is already an array, return it
    if (Array.isArray(features)) return features
    // If features is a string, split by comma
    if (typeof features === 'string') {
      return features.split(',').map(f => f.trim()).filter(f => f)
    }
    return []
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Pricing Plans</h1>
          <p className="text-xl text-white/80 mb-8">
            Transparent pricing with no hidden fees. Choose the plan that fits your business.
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading plans...</p>
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No plans available at the moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {plans.map((plan, index) => {
                const features = parseFeatures(plan.features)
                const isPopular = plan.isPopular || false
                const displayPrice = parseFloat(plan.price) === 0 ? 'Free' : formatINR(plan.price)
                const period = plan.duration ? `/${plan.duration}` : ''

                return (
                  <div key={plan._id || index} className={`relative bg-white rounded-2xl shadow-lg overflow-hidden ${isPopular ? 'ring-2 ring-primary-600 transform scale-105' : ''}`}>
                    {isPopular && (
                      <div className="bg-primary-600 text-white text-center py-2 text-sm font-semibold">
                        Most Popular
                      </div>
                    )}
                    <div className="p-8">
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                      <div className="mb-4">
                        <span className="text-4xl font-bold text-gray-900">{displayPrice}</span>
                        <span className="text-gray-600">{period}</span>
                      </div>
                      <p className="text-gray-600 mb-8">{plan.description || 'Flexible plan for your business needs'}</p>

                      <Link to="/login">
                        <Button className={`w-full mb-8 ${isPopular ? 'bg-primary-600 hover:bg-primary-700' : 'bg-gray-900 hover:bg-gray-800'} text-white`}>
                          {parseFloat(plan.price) === 0 ? 'Get Started' : 'Start Free Trial'}
                        </Button>
                      </Link>

                      <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900">What's included:</h4>
                        {features.length > 0 ? (
                          features.map((feature, i) => (
                            <div key={i} className="flex items-center">
                              <Check className="text-green-500 mr-3" size={20} />
                              <span className="text-gray-700">{feature}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-gray-500 text-sm">No features listed</p>
                        )}
                      </div>

                      {/* Additional plan details */}
                      <div className="mt-6 pt-6 border-t space-y-2 text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>User Limit:</span>
                          <span className="font-medium">{plan.userLimit || 'Unlimited'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Event Limit:</span>
                          <span className="font-medium">{plan.eventLimit || 'Unlimited'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Storage:</span>
                          <span className="font-medium">{plan.storageLimitGB || 'Unlimited'} GB</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* FAQ Section */}
          <div className="mt-16 text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-8">Frequently Asked Questions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              <div className="text-left">
                <h4 className="font-semibold text-gray-900 mb-2">Can I change plans anytime?</h4>
                <p className="text-gray-600">Yes, you can upgrade or downgrade your plan at any time. Changes take effect at the next billing cycle.</p>
              </div>
              <div className="text-left">
                <h4 className="font-semibold text-gray-900 mb-2">Is there a free trial?</h4>
                <p className="text-gray-600">Yes, all plans come with a 14-day free trial. No credit card required.</p>
              </div>
              <div className="text-left">
                <h4 className="font-semibold text-gray-900 mb-2">What payment methods do you accept?</h4>
                <p className="text-gray-600">We accept all major credit cards, PayPal, and bank transfers for enterprise plans.</p>
              </div>
              <div className="text-left">
                <h4 className="font-semibold text-gray-900 mb-2">Can I cancel anytime?</h4>
                <p className="text-gray-600">Yes, you can cancel your subscription at any time. No cancellation fees.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
