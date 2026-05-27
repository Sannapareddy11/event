import { useState, useEffect } from 'react'
import { Calendar, MapPin, User, Clock, ArrowRight, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { StatusBadge } from '@/components/dashboard/StatusBadge'

export default function TotalEvents() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchEvents()
  }, [])

  const fetchEvents = async () => {
    try {
      setLoading(true)
      const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000"
      const response = await fetch(`${BASE}/api/events/public/events`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        setEvents(data || [])
      } else {
        setError('Failed to load events')
      }
    } catch (error) {
      setError('Failed to load events')
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date) => {
    if (!date) return 'TBD'
    return new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const truncateDescription = (text, maxLength = 100) => {
    if (!text) return 'No description available'
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">All Events</h1>
          <p className="text-xl text-white/80 mb-8">
            Discover amazing events happening around you
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Events Section */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">All Events</h2>
            <p className="text-gray-600">Showing {events.length} events</p>
          </div>

          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading events...</p>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={fetchEvents}
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                Try Again
              </button>
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-16">
              <Calendar className="text-gray-400 mx-auto mb-4" size={48} />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Events Found</h3>
              <p className="text-gray-600">Check back later for upcoming events.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {events.map((event) => (
                <div
                  key={event._id || event.id}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 overflow-hidden border border-gray-100"
                >
                  {/* Event Card Header */}
                  <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-4 py-3">
                    <div className="flex items-center justify-between">
                      <StatusBadge status={event.status || 'upcoming'} />
                      <span className="text-xs text-white/80 font-mono">
                        #{(event._id || event.id)?.slice(-6) || 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* Event Card Body */}
                  <div className="p-5">
                    {/* Event Title */}
                    <h3 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2" title={event.title || event.name}>
                      {event.title || event.name || 'Untitled Event'}
                    </h3>

                    {/* Event Details */}
                    <div className="space-y-3 mb-4">
                      {/* Date */}
                      <div className="flex items-start gap-2">
                        <Calendar className="text-primary-600 flex-shrink-0 mt-0.5" size={16} />
                        <div>
                          <p className="text-sm text-gray-900 font-medium">
                            {formatDate(event.startDate || event.date)}
                          </p>
                          {event.endDate && event.endDate !== event.startDate && (
                            <p className="text-xs text-gray-500">
                              to {formatDate(event.endDate)}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Location */}
                      <div className="flex items-start gap-2">
                        <MapPin className="text-primary-600 flex-shrink-0 mt-0.5" size={16} />
                        <p className="text-sm text-gray-600 line-clamp-2" title={event.location}>
                          {event.location || 'Location TBD'}
                        </p>
                      </div>

                      {/* Organizer */}
                      <div className="flex items-start gap-2">
                        <User className="text-primary-600 flex-shrink-0 mt-0.5" size={16} />
                        <p className="text-sm text-gray-600 line-clamp-1" title={event.organizer || event.client || event.tenantName || event.createdBy?.name}>
                          {event.organizer || event.client || event.tenantName || event.createdBy?.name || 'Organizer TBD'}
                        </p>
                      </div>

                      {/* Duration (if available) */}
                      {event.duration && (
                        <div className="flex items-start gap-2">
                          <Clock className="text-primary-600 flex-shrink-0 mt-0.5" size={16} />
                          <p className="text-sm text-gray-600">{event.duration}</p>
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-sm text-gray-500 mb-4 line-clamp-3" title={event.description}>
                      {truncateDescription(event.description)}
                    </p>

                    {/* Event Type Badge */}
                    {event.type && (
                      <div className="mb-4">
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                          {event.type}
                        </span>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Link
                        to="/login"
                        className="flex-1"
                      >
                        <Button className="w-full text-sm" size="sm">
                          <Eye size={14} className="mr-2" />
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-primary-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Want to Create Your Own Events?</h2>
          <p className="text-xl text-white/80 mb-8">
            Join our platform and start managing your events professionally
          </p>
          <Link to="/login">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Get Started
            </Button>
          </Link>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
