import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X, User, Mail, Phone, MessageSquare } from 'lucide-react'
import Button from '../common/Button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ctaDemoRequestAPI } from '@/lib/api'

export default function CtaSection() {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    userName: '',
    email: '',
    number: '',
    date: '',
    description: '',
    status: 'pending',
    priority: 'medium'
  })

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleStatusChange = (value) => {
    setFormData({
      ...formData,
      priority: value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    console.log('Form submitted:', formData)

    // Validate required fields
    if (!formData.userName || !formData.email || !formData.number || !formData.date || !formData.description) {
      console.error('Missing required fields:', formData)
      alert('Please fill in all required fields.')
      return
    }

    try {
      // Prepare data for API
      const requestData = {
        userName: formData.userName,
        email: formData.email,
        phone: formData.number,
        date: formData.date,
        description: formData.description,
        status: formData.status,
        priority: formData.priority
      }

      console.log('Sending POST request with data:', requestData)

      // Use ctaDemoRequestAPI
      await ctaDemoRequestAPI.create(requestData)

      alert('Thank you for scheduling a demo! Your request has been saved to database.')
      setShowForm(false)
      setFormData({ userName: '', email: '', number: '', date: '', description: '', status: 'pending', priority: 'medium' })

    } catch (error) {
      console.error('Error details:', error)
      alert('Error submitting request: ' + error.message)
    }
  }

  return (
    <section className="py-24 bg-gradient-to-br from-primary-900 to-primary-700 px-4">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-4xl lg:text-5xl font-black text-white mb-5 leading-tight">
          Ready to Transform Your Event Business?
        </h2>
        <p className="text-white/70 text-lg mb-10">
          Join 500+ companies already using EventVerse ERP to scale their operations.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/login">
            <Button size="xl" className="bg-white text-primary-800 hover:bg-primary-50 border-0 font-bold shadow-xl hover:-translate-y-1 transition-transform px-8 py-4">
              Start Free Trial  
            </Button>
          </Link>
          <Button 
            variant="outline" 
            size="xl" 
            className="bg-white text-primary-800 border-0 font-bold shadow-xl hover:-translate-y-1 transition-transform px-8 py-4"
            onClick={() => setShowForm(true)}
          >
            Schedule Demo 
          </Button>
        </div>

        {/* Demo Booking Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              {/* Form Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900">Schedule Demo</h2>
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
                      
                      className="w-full pl-10 pr-4 pt-2 pb-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder="name"
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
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
                      
                      className="w-full pl-10 pr-4 pt-2 pb-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder="email"
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      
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
                      
                      className="w-full pl-10 pr-4 pt-2 pb-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                      placeholder="phone number"
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                    </label>
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      placeholder='date'
                      onChange={handleInputChange}
                      className="w-full pl-4 pr-4 pt-2 pb-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent peer"
                    />
                    <label 
                      className="absolute left-4 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
                      {/* Preferred Date */}
                    </label>
                  </div>
                </div>

                <div>
                  {/* <label className="block text-sm font-medium text-gray-700 mb-2">
                  </label> */}
                  <Select value={formData.priority} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-full border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="relative">
                    <MessageSquare size={18} className="absolute left-3 top-3 text-gray-400 z-10" />
                    <textarea
                      name="description"
                      placeholder="Description"
                      value={formData.description}
                      onChange={handleInputChange}
                      
                      rows={4}
                      className="w-full pl-10 pr-4 pt-2 pb-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none peer"
                        
                    />
                    <label 
                      className="absolute left-10 top-2 text-sm text-gray-500 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-sm peer-focus:text-primary-600 peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-sm peer-[:not(:placeholder-shown)]:text-primary-600"
                    >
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
