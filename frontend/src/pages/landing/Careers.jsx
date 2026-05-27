import { MapPin, Briefcase, Clock, DollarSign, Users, Heart, Target, Award } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'
import { useEffect } from 'react'

const openings = [
  {
    title: 'Senior Frontend Developer',
    department: 'Engineering',
    location: 'Remote',
    type: 'Full-time',
    experience: '5+ years',
    description: 'We are looking for an experienced frontend developer to help build our next-generation event management platform.',
    requirements: [
      'Expert knowledge of React, TypeScript, and modern JavaScript',
      'Experience with state management (Redux, Zustand, etc.)',
      'Strong understanding of UI/UX principles',
      'Experience with testing frameworks',
      'Excellent problem-solving skills'
    ],
    benefits: ['Competitive salary', 'Remote work', 'Health insurance', 'Professional development']
  },
  {
    title: 'Backend Engineer',
    department: 'Engineering',
    location: 'Hybrid (Hyderabad)',
    type: 'Full-time',
    experience: '3+ years',
    description: 'Join our backend team to build scalable APIs and services that power thousands of events worldwide.',
    requirements: [
      'Strong experience with Node.js and Express.js',
      'Knowledge of databases (PostgreSQL, MongoDB)',
      'Experience with cloud services (AWS, GCP)',
      'Understanding of microservices architecture',
      'Security best practices knowledge'
    ],
    benefits: ['Competitive salary', 'Hybrid work model', 'Stock options', 'Health insurance']
  },
  {
    title: 'Product Designer',
    department: 'Design',
    location: 'Remote',
    type: 'Full-time',
    experience: '3+ years',
    description: 'Help us create intuitive and beautiful interfaces that make event management effortless.',
    requirements: [
      'Strong portfolio of web/mobile app designs',
      'Proficiency in Figma, Sketch, or similar tools',
      'Understanding of user-centered design principles',
      'Experience with design systems',
      'Ability to work with engineering teams'
    ],
    benefits: ['Competitive salary', 'Remote work', 'Creative freedom', 'Professional development']
  },
  {
    title: 'Sales Executive',
    department: 'Sales',
    location: 'Hybrid (Hyderabad)',
    type: 'Full-time',
    experience: '2+ years',
    description: 'Drive growth by helping event management companies discover how EventVerse can transform their business.',
    requirements: [
      'Experience in B2B software sales',
      'Excellent communication and presentation skills',
      'Understanding of SaaS business models',
      'Ability to build relationships with C-level executives',
      'Self-motivated and target-driven'
    ],
    benefits: ['Competitive salary + commission', 'Hybrid work', 'Uncapped earning potential', 'Career growth']
  }
]

const benefits = [
  {
    icon: 'Heart',
    title: 'Health & Wellness',
    description: 'Comprehensive health insurance, mental health support, and wellness programs'
  },
  {
    icon: 'Clock',
    title: 'Work-Life Balance',
    description: 'Flexible working hours, remote-first culture, and generous vacation policy'
  },
  {
    icon: 'Target',
    title: 'Growth & Development',
    description: 'Professional development budget, training programs, and career advancement opportunities'
  },
  {
    icon: 'DollarSign',
    title: 'Financial Security',
    description: 'Competitive salary, stock options, and retirement savings plans'
  },
  {
    icon: 'Users',
    title: 'Team Culture',
    description: 'Collaborative environment, team events, and inclusive workplace'
  },
  {
    icon: 'Award',
    title: 'Recognition',
    description: 'Performance bonuses, awards program, and celebration of achievements'
  }
]

export default function Careers() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">Join Our Team</h1>
          <p className="text-xl text-white/80 mb-8">
            Help us build the future of event management technology
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Why Join Us */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Why Join EventVerse?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => {
              const IconComponent = eval(benefit.icon)
              return (
                <div key={index} className="text-center">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <IconComponent className="text-primary-700" size={32} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{benefit.title}</h3>
                  <p className="text-gray-600">{benefit.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Open Positions */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Open Positions</h2>
          <div className="space-y-6">
            {openings.map((job, index) => (
              <div key={index} className="bg-white rounded-xl p-8 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{job.title}</h3>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Briefcase size={16} />
                        {job.department}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin size={16} />
                        {job.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={16} />
                        {job.type}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={16} />
                        {job.experience}
                      </span>
                    </div>
                  </div>
                  <Button className="mt-4 lg:mt-0">
                    Apply Now
                  </Button>
                </div>
                
                <p className="text-gray-700 mb-6">{job.description}</p>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-bold text-gray-900 mb-3">Requirements</h4>
                    <ul className="space-y-2">
                      {job.requirements.map((req, i) => (
                        <li key={i} className="flex items-start text-gray-700">
                          <div className="w-1.5 h-1.5 bg-primary-600 rounded-full mr-3 mt-2"></div>
                          {req}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 mb-3">Benefits</h4>
                    <ul className="space-y-2">
                      {job.benefits.map((benefit, i) => (
                        <li key={i} className="flex items-start text-gray-700">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-3 mt-2"></div>
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Culture Section */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Our Culture</h2>
          <p className="text-xl text-gray-600 mb-12">
            We're building a team of passionate individuals who are committed to excellence and innovation
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">50+</div>
              <div className="text-gray-600">Team Members</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">15+</div>
              <div className="text-gray-600">Countries</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-primary-600 mb-2">4.8</div>
              <div className="text-gray-600">Employee Rating</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-primary-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Don't See the Right Fit?</h2>
          <p className="text-xl text-white/80 mb-8">
            We're always looking for talented people. Send us your resume and we'll keep you in mind for future opportunities.
          </p>
          <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
            Send Resume
          </Button>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
