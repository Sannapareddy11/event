import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'

const iconMap = {
  Mail,
  MapPin,
  Phone
}

const footerLinks = {
  Product:  [
    { label: 'Features', href: '/features', isLink: true },
    { label: 'Pricing', href: '/pricing', isLink: true },
    { label: 'Security', href: '/security', isLink: true }
  ],
  Company:  [
    { label: 'About Us', href: '/about', isLink: true },
    { label: 'Blog', href: '/blog', isLink: true },
    { label: 'Careers', href: '/careers', isLink: true }
  ],
  Support:  [
    { label: 'support@ultrakeyit.com', href: 'mailto:support@ultrakeyit.com', icon: 'Mail' },
    { label: 'Flat No: 204, 2nd Floor, Cyber Residency, Hyderabad', href: 'https://www.google.com/maps/dir//Ultrakey+IT+Solutions+Private+Limited,+Flat+No:+204,+2nd+Floor,+Cyber+Residency,+above+Indian+Bank,+Indira+Nagar,+Gachibowli,+Hyderabad,+Telangana+500032/@17.4555136,78.348288,12z/data=!4m8!4m7!1m0!1m5!1m1!1s0x4f7a26b96d6c0b61:0x6b3acb732ef5e3!2m2!1d78.35969!2d17.4417014?entry=ttu&g_ep=EgoyMDI2MDUwNi4wIKXMDSoASAFQAw%3D%3D', icon: 'MapPin', isExternal: true },
    { label: '+91 63004 40316', href: 'tel:+916300440316', icon: 'Phone' }
  ],
}

export default function Footer() {
  return (
    <footer id="contact" className="bg-primary-900 text-white/70 px-4 pt-16 pb-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-14 mb-12 justify-items-stretch">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-primary-700 flex items-center justify-center text-white font-black text-xs">EV</div>
              <span className="text-white font-bold text-sm">EventVerse ERP</span>
            </div>
            <p className="text-sm leading-relaxed">
              The complete multi-tenant ERP solution for modern event management companies.
            </p>
          </div>
          {Object.entries(footerLinks).map(([title, items]) => (
            <div key={title}>
              <p className="text-white font-bold text-sm mb-4">{title}</p>
              <ul className="space-y-2.5">
                {items.map((item, index) => {
                  const IconComponent = item.icon ? iconMap[item.icon] : null
                  if (item.isLink) {
                    return (
                      <li key={index}>
                        <Link
                          to={item.href}
                          className="text-sm hover:text-primary-300 transition-colors"
                        >
                          {item.label}
                        </Link>
                      </li>
                    )
                  }
                  return (
                    <li key={index}>
                      <a
                        href={item.href}
                        target={item.isExternal ? "_blank" : undefined}
                        rel={item.isExternal ? "noopener noreferrer" : undefined}
                        className="text-sm hover:text-primary-300 transition-colors flex items-center gap-2"
                      >
                        {IconComponent && <IconComponent size={17} />}
                        {item.label}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span>© 2026 EventVerse ERP. All rights reserved.</span>
          <div className="flex gap-5">
            <Link to="/privacy" className="hover:text-primary-300 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary-300 transition-colors">Terms of Service</Link>
            <Link to="/cookies" className="hover:text-primary-300 transition-colors">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
