import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'

export default function Testimonials() {
  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Event Manager",
      company: "TechEvents Inc.",
      content: "EventVerse ERP has transformed how we manage our events. The multi-tenant support is exactly what we needed for our growing business.",
      rating: 5
    },
    {
      name: "Michael Chen",
      role: "CEO",
      company: "Global Events Co.",
      content: "The analytics and reporting features have given us insights we never had before. Our team productivity has increased by 40%.",
      rating: 5
    },
    {
      name: "Emily Rodriguez",
      role: "Operations Director",
      company: "Elite Productions",
      content: "From staff management to vendor coordination, everything is now in one place. The support team is incredibly responsive.",
      rating: 5
    },
    {
      name: "David Thompson",
      role: "Event Coordinator",
      company: "Summit Events",
      content: "The real-time budget tracking and expense management have saved us countless hours and reduced errors significantly.",
      rating: 5
    },
    {
      name: "Lisa Wang",
      role: "Marketing Manager",
      company: "Creative Events",
      content: "We've tried several event management platforms, but EventVerse ERP is by far the most comprehensive and user-friendly.",
      rating: 5
    },
    {
      name: "James Miller",
      role: "Founder",
      company: "StartUp Events",
      content: "The scalability of this platform is amazing. We started small and have grown to manage hundreds of events seamlessly.",
      rating: 5
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Client Testimonials</h1>
          <p className="text-xl text-white/80 mb-8">
            Hear what our clients say about EventVerse ERP
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">What Our Clients Say</h2>
            <p className="text-gray-600">Trusted by event management companies worldwide</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-amber-400">★</span>
                  ))}
                </div>
                <p className="text-gray-600 mb-6 leading-relaxed">"{testimonial.content}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{testimonial.name}</p>
                    <p className="text-sm text-gray-500">{testimonial.role}, {testimonial.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
