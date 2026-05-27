import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Button from '../common/Button'

const navLinks = ['Features', 'Pricing', 'Testimonials', 'Contact']

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm' : ''
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-18">
          {/* Logo */}
          <Link 
            to="/"
            className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
          >
            <div className="w-9 h-9 rounded-xl bg-primary-700 flex items-center justify-center text-white font-black text-sm">EV</div>
            <span className={`font-black text-lg ${scrolled ? 'text-slate-800' : 'text-white'}`}>
              EventVerse <span className="text-primary-400">ERP</span>
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((l) => {
              const routeMap = {
                'Features': '/features',
                'Pricing': '/pricing',
                'Testimonials': '/testimonials',
                'Contact': '/contact'
              }
              const route = routeMap[l] || `#${l.toLowerCase()}`
              return (
                <Link
                  key={l}
                  to={route}
                  className={`text-sm font-medium transition-colors ${
                    scrolled ? 'text-slate-500 hover:text-primary-700' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {l}
                </Link>
              )
            })}
            <Link to="/login">
              <Button size="sm">Login</Button>
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className={`md:hidden p-2 rounded-lg ${scrolled ? 'text-slate-600' : 'text-white'}`}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 shadow-lg px-4 py-4 flex flex-col gap-3">
          {navLinks.map((l) => {
            const routeMap = {
              'Features': '/features',
              'Pricing': '/pricing',
              'Testimonials': '/testimonials',
              'Contact': '/contact'
            }
            const route = routeMap[l] || `#${l.toLowerCase()}`
            return (
              <Link
                key={l}
                to={route}
                className="text-sm font-medium text-slate-600 hover:text-primary-700 py-1"
                onClick={() => setMobileOpen(false)}
              >
                {l}
              </Link>
            )
          })}
          <Link to="/login" onClick={() => setMobileOpen(false)}>
            <Button className="w-full">Sign In</Button>
          </Link>
        </div>
      )}
    </nav>
  )
}
