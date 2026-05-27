import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Zap, X, User, Mail, Phone, MessageSquare } from 'lucide-react'
import { getDynamicStats, defaultStats } from '../../data/mockData'
import Button from '../common/Button'
import { heroSectionAPI } from '@/lib/api'

export default function HeroSection() {
  const [showForm, setShowForm] = useState(false)
  const [stats, setStats] = useState(defaultStats)
  const [heroData, setHeroData] = useState({
    heading: "The Complete ERP for Event Management Companies",
    subtitle: "Event Management Companies",
    description: "Manage tenants, events, teams, and revenue on one powerful platform. Built for agencies, planners, and enterprise event businesses."
  })
  const [formData, setFormData] = useState({
    userName: '',
    email: '',
    number: '',
    description: ''
  })

  // Fetch dynamic stats from backend
  useEffect(() => {
    const loadStats = async () => {
      const dynamicStats = await getDynamicStats()
      if (dynamicStats) {
        setStats(dynamicStats)
      }
    }
    loadStats()
  }, [])

  // Fetch hero section data from backend
  useEffect(() => {
    const loadHeroData = async () => {
      try {
        const data = await heroSectionAPI.getActive()
        if (data) {
          setHeroData({
            heading: data.heading || "The Complete ERP for Event Management Companies",
            subtitle: data.subtitle || "Event Management Companies",
            description: data.description || "Manage tenants, events, teams, and revenue on one powerful platform. Built for agencies, planners, and enterprise event businesses."
          })
        }
      } catch (error) {
        console.error('Error fetching hero section data:', error)
        // Keep default values on error
      }
    }
    loadHeroData()
  }, [])

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    console.log('Form submitted:', formData)
    // Handle form submission here
    alert('Thank you for booking a call! We will contact you soon.')
    setShowForm(false)
    setFormData({ userName: '', email: '', number: '', description: '' })
  }

  return (
    <section className="relative min-h-[600px] lg:min-h-[700px] flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 px-4 pt-20 pb-16">
      {/* Decorative rings */}
      {[400, 600, 800, 350].map((size, i) => (
        <div
          key={i}
          className="absolute rounded-full border border-white/5 pointer-events-none"
          style={{
            width: size, height: size,
            top: ['8%','55%','20%','-8%'][i],
            left: ['65%','72%','-4%','35%'][i],
          }}
        />
      ))}

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        {/* Pill */}
        <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-1.5 mb-8 backdrop-blur-sm">
          <Zap size={13} className="text-amber-400" />
          <span className="text-white/90 text-xs font-medium">Now with AI-powered event suggestions</span>
        </div>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-[1.05] tracking-tight mb-6">
          {heroData.heading}<br />
          <span className="text-primary-300">{heroData.subtitle}</span>
        </h1>

        <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
          {heroData.description}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/contact">
            <Button variant="secondary" size="xl" className="bg-white text-primary-800 hover:bg-primary-50 border-0 font-bold shadow-xl hover:-translate-y-1 transition-transform px-8 py-4">
              View Contact Request <ArrowRight size={18} />
            </Button>
          </Link>
          <Link to="/contact">
            <Button 
              variant="outline" 
              size="xl" 
              className="px-8 py-4 hover:border-primary-300 transition-all duration-200"
            >
              Book a Call
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-2xl sm:text-3xl font-black text-white">{s.value}</p>
              <p className="text-xs text-white/60 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Booking Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              {/* Form Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900">Book a Call</h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <div className="relative">
                    <User size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                    <input
                      type="text"
                      name="userName"
                      value={formData.userName}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 pt-6 pb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder=" "
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      User Name
                    </label>
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <Mail size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 pt-6 pb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder=" "
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      Email
                    </label>
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <Phone size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                    <input
                      type="tel"
                      name="number"
                      value={formData.number}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 pt-6 pb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder=" "
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      Phone Number
                    </label>
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <MessageSquare size={18} className="absolute left-3 top-3 text-gray-400 z-10" />
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full pl-10 pr-4 pt-6 pb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none peer"
                      placeholder=" "
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      Description
                    </label>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-primary-600 hover:bg-primary-700 text-white"
                  >
                    Submit
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
