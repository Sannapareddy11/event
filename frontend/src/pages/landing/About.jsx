import { Users, Target, Award, Globe, Heart, Briefcase } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { useEffect } from 'react'

const values = [
  {
    icon: 'Target',
    title: 'Mission',
    description: 'To empower event management companies with cutting-edge technology that simplifies operations and drives growth.'
  },
  {
    icon: 'Heart',
    title: 'Vision',
    description: 'To become the global leader in event management ERP solutions, transforming how events are planned and executed.'
  },
  {
    icon: 'Award',
    title: 'Values',
    description: 'Innovation, reliability, and customer success drive everything we do.'
  }
]

const stats = [
  { number: '500+', label: 'Companies Trust Us' },
  { number: '10,000+', label: 'Events Managed' },
  { number: '99.9%', label: 'Uptime' },
  { number: '24/7', label: 'Support' }
]

const team = [
  {
    name: 'Sarah Johnson',
    role: 'CEO & Founder',
    description: '15+ years in event management technology',
    image: '/team/sarah.jpg'
  },
  {
    name: 'Michael Chen',
    role: 'CTO',
    description: 'Former Google engineer, scalability expert',
    image: '/team/michael.jpg'
  },
  {
    name: 'Emily Davis',
    role: 'Head of Product',
    description: 'Product visionary with 10+ years experience',
    image: '/team/emily.jpg'
  },
  {
    name: 'David Wilson',
    role: 'Head of Sales',
    description: 'Enterprise sales expert, customer-focused',
    image: '/team/david.jpg'
  }
]

export default function About() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">About EventVerse ERP</h1>
          <p className="text-xl text-white/80 mb-8">
            We're building the future of event management technology
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Our Story</h2>
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <p className="text-gray-700 leading-relaxed mb-6">
              Founded in 2020, EventVerse ERP was born from a simple observation: event management companies were struggling with fragmented tools and inefficient processes. Our founders, having worked in the event industry for years, knew there had to be a better way.
            </p>
            <p className="text-gray-700 leading-relaxed mb-6">
              What started as a small team with a big vision has grown into a comprehensive platform serving over 500 companies worldwide. We've helped our clients manage more than 10,000 events, saving them countless hours and enabling them to focus on what they do best - creating amazing experiences.
            </p>
            <p className="text-gray-700 leading-relaxed">
              Today, we continue to innovate, adding new features and capabilities based on real-world feedback from our amazing community of event professionals.
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">What Drives Us</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => {
              const IconComponent = eval(value.icon)
              return (
                <div key={index} className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <IconComponent className="text-primary-700" size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{value.title}</h3>
                  <p className="text-gray-600">{value.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">{stat.number}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Meet Our Team</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {team.map((member, index) => (
              <div key={index} className="text-center">
                <div className="w-32 h-32 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <Users className="text-gray-400" size={48} />
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{member.name}</h3>
                <p className="text-primary-600 font-medium mb-2">{member.role}</p>
                <p className="text-gray-600 text-sm">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Culture */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Our Culture</h2>
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="font-bold text-gray-900 mb-4">Work Environment</h3>
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-700">
                    <Briefcase className="text-primary-600 mr-3" size={16} />
                    Remote-first culture
                  </li>
                  <li className="flex items-center text-gray-700">
                    <Briefcase className="text-primary-600 mr-3" size={16} />
                    Flexible working hours
                  </li>
                  <li className="flex items-center text-gray-700">
                    <Briefcase className="text-primary-600 mr-3" size={16} />
                    Continuous learning opportunities
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-4">Benefits</h3>
                <ul className="space-y-3">
                  <li className="flex items-center text-gray-700">
                    <Heart className="text-primary-600 mr-3" size={16} />
                    Comprehensive health coverage
                  </li>
                  <li className="flex items-center text-gray-700">
                    <Heart className="text-primary-600 mr-3" size={16} />
                    Generous vacation policy
                  </li>
                  <li className="flex items-center text-gray-700">
                    <Heart className="text-primary-600 mr-3" size={16} />
                    Professional development budget
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-primary-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Join Us on Our Journey</h2>
          <p className="text-xl text-white/80 mb-8">
            Whether you're looking to manage events better or join our team, we'd love to hear from you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/login">
              <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
                Start Your Journey
              </Button>
            </Link>
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              View Careers
            </Button>
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
