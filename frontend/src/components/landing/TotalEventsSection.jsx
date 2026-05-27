import { useState, useEffect } from 'react'
import { Calendar, MapPin, User, Clock, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import { StatusBadge } from '@/components/dashboard/StatusBadge'

export default function TotalEventsSection() {
  const [currentIndex, setCurrentIndex] = useState(0)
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

  const itemsPerSlide = 4
  const totalSlides = Math.ceil(events.length / itemsPerSlide)

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides)
  }

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides)
  }

  const goToSlide = (index) => {
    setCurrentIndex(index)
  }

  const getVisibleEvents = () => {
    const start = currentIndex * itemsPerSlide
    const end = start + itemsPerSlide
    return events.slice(start, end)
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
    <section className="py-16 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* Header with Arrows */}
        <div className="flex items-center justify-between mb-12">
          <div className="text-start flex-1">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">All Events</h2>
            <p className="text-gray-600">Discover amazing events happening around you</p>
          </div>
          
          {/* Navigation Arrows */}
          {!loading && !error && events.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={prevSlide}
                className="bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 transition-colors border border-gray-200"
                disabled={totalSlides <= 1}
              >
                <ChevronLeft className="text-gray-700" size={24} />
              </button>
              <button
                onClick={nextSlide}
                className="bg-white shadow-lg rounded-full p-3 hover:bg-gray-50 transition-colors border border-gray-200"
                disabled={totalSlides <= 1}
              >
                <ChevronRight className="text-gray-700" size={24} />
              </button>
            </div>
          )}
        </div>

        {/* Loading State */}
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
          <>
            {/* Events Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {getVisibleEvents().map((event) => (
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

            {/* Carousel Dots */}
            {totalSlides > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {Array.from({ length: totalSlides }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToSlide(index)}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      index === currentIndex ? 'bg-primary-600' : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* View All Button */}
        <div className="text-center mt-12">
          <Link to="/total-events">
            <Button variant="outline" className="border-primary-600 text-primary-600 hover:bg-primary-50">
              View All Events
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
