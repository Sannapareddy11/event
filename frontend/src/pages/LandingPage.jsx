import Navbar from '../components/landing/Navbar'
import HeroSection from '../components/landing/HeroSection'
import FeaturesSection from '../components/landing/FeaturesSection'
import ModeSection from '../components/landing/ModeSection'
import HowItWorks from '../components/landing/HowItWorks'
import PricingSection from '../components/landing/PricingSection'
// import TotalEventsSection from '../components/landing/TotalEventsSection'
import TestimonialsSection from '../components/landing/TestimonialsSection'
import CtaSection from '../components/landing/CtaSection'
import Footer from '../components/landing/Footer'
import BackToTop from '../components/landing/BackToTop'

export default function LandingPage() {
  return (
    <div className="font-sans">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
            {/* <TotalEventsSection /> */}

      <ModeSection />
      <HowItWorks />
      <PricingSection />
      <TestimonialsSection />
      <CtaSection />
      <Footer />
      <BackToTop />
    </div>
  )
}
