import { Calendar, User, ArrowRight, Search, Tag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import Button from '../../components/common/Button'
import Navbar from '../../components/landing/Navbar'
import Footer from '../../components/landing/Footer'

const blogPosts = [
  {
    id: 1,
    title: 'The Future of Event Management: AI and Automation',
    excerpt: 'Discover how artificial intelligence is revolutionizing event planning and management, from automated scheduling to predictive analytics.',
    author: 'Sarah Johnson',
    date: '2024-03-15',
    category: 'Technology',
    readTime: '5 min read',
    image: '/blog/ai-events.jpg'
  },
  {
    id: 2,
    title: '10 Best Practices for Multi-Tenant Event Management',
    excerpt: 'Learn essential strategies for managing multiple event companies efficiently while maintaining data isolation and security.',
    author: 'Michael Chen',
    date: '2024-03-10',
    category: 'Best Practices',
    readTime: '8 min read',
    image: '/blog/multi-tenant.jpg'
  },
  {
    id: 3,
    title: 'Event Budget Management: Tips from Industry Experts',
    excerpt: 'Expert insights on creating and managing event budgets, tracking expenses, and maximizing ROI for your clients.',
    author: 'Emily Davis',
    date: '2024-03-05',
    category: 'Finance',
    readTime: '6 min read',
    image: '/blog/budget-management.jpg'
  },
  {
    id: 4,
    title: 'Security Considerations for Event Management Software',
    excerpt: 'Essential security measures every event management company should implement to protect client data and ensure compliance.',
    author: 'David Wilson',
    date: '2024-02-28',
    category: 'Security',
    readTime: '7 min read',
    image: '/blog/security.jpg'
  },
  {
    id: 5,
    title: 'Scaling Your Event Business: From Local to Global',
    excerpt: 'Strategies for expanding your event management business internationally while maintaining quality and consistency.',
    author: 'Sarah Johnson',
    date: '2024-02-20',
    category: 'Business Growth',
    readTime: '10 min read',
    image: '/blog/scaling.jpg'
  },
  {
    id: 6,
    title: 'Client Communication: Building Lasting Relationships',
    excerpt: 'Effective communication strategies for event managers to build trust and ensure client satisfaction throughout the event lifecycle.',
    author: 'Emily Davis',
    date: '2024-02-15',
    category: 'Client Relations',
    readTime: '5 min read',
    image: '/blog/communication.jpg'
  }
]

const categories = ['All', 'Technology', 'Best Practices', 'Finance', 'Security', 'Business Growth', 'Client Relations']

export default function Blog() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')

  // Filter blog posts based on selected category and search term
  const filteredPosts = blogPosts.filter(post => {
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory
    const matchesSearch = searchTerm === '' || 
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.author.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600 text-white px-4 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">EventVerse Blog</h1>
          <p className="text-xl text-white/80 mb-8">
            Insights, tips, and trends for event management professionals
          </p>
          <Link to="/">
            <Button variant="secondary" className="bg-white text-primary-800 hover:bg-primary-50">
              Back to Home
            </Button>
          </Link>
        </div>
      </section>

      {/* Search and Filter */}
      <section className="py-8 px-4 bg-white border-b">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search articles..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    selectedCategory === category
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Blog Posts Grid */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          {filteredPosts.length === 0 ? (
            <div className="text-center py-16">
              <Calendar className="text-gray-400 mx-auto mb-4" size={48} />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No articles found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm && selectedCategory !== 'All' 
                  ? `No articles found matching "${searchTerm}" in "${selectedCategory}" category.`
                  : searchTerm 
                  ? `No articles found matching "${searchTerm}".`
                  : `No articles found in "${selectedCategory}" category.`
                }
              </p>
              <button 
                onClick={() => {
                  setSearchTerm('')
                  setSelectedCategory('All')
                }}
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredPosts.map((post) => (
                <article key={post.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    <Calendar className="text-gray-400" size={48} />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                      <span className="flex items-center gap-1">
                        <Tag size={14} />
                        {post.category}
                      </span>
                      <span>{post.readTime}</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-gray-600 mb-4 line-clamp-3">
                      {post.excerpt}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <User size={16} />
                        <span>{post.author}</span>
                        <span>·</span>
                        <span>{new Date(post.date).toLocaleDateString()}</span>
                      </div>
                      <button className="text-primary-600 hover:text-primary-700 font-medium text-sm flex items-center gap-1">
                        Read More
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="py-16 px-4 bg-primary-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Stay Updated</h2>
          <p className="text-xl text-white/80 mb-8">
            Get the latest insights and trends delivered to your inbox
          </p>
          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 px-4 py-3 h-12 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-white"
            />
            <Button className="bg-white text-primary-600 hover:bg-primary-50 h-12 px-6">
              Subscribe
            </Button>
          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  )
}
